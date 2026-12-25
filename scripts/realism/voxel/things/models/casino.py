"""The casino floor: machines and tables. Screens, reels, layouts and cards stay sharp; cubes make the rest."""
from vkit import *
CH = 'chrome #d5d9de'; CD = 'chrome #8b9097'; GOLD = 'gold #dfc28c'; DEEP = 'gold #ae8d5a'; BK = 'lacquer #131417'; RUB = 'rubber #1b1c1f'
WAL = grain('wood #4e2f1c', 'wood #432716', 'wood #5a3823', ax='x', n=12, w=(5, 3, 2)); WALY = grain('wood #4e2f1c', 'wood #432716', 'wood #5a3823', ax='y', n=12, w=(5, 3, 2)); WAL2 = grain('wood #6b4327', 'wood #5e3a20', 'wood #774d2f', ax='y', n=12, w=(5, 3, 2))
sharp = lambda p, i: __import__('kit').NAMES[p.m] in SHARP      # of the old model only what is no cube


def front(E, x, c, w=1, v=None):
    """a strip down the front edge of a cabinet"""
    v.line([(x, y, z) for z, y in E], c, w=w)


def slots(name, body, body2, glow, glow2):
    def f(v):
        q = v.h; P = [(.30, 0), (.30, .0625), (.325, .10), (.325, .6625), (.40, .70), (.40, .7625), (.175, .8625), (.125, .90), (.05, 1.60), (.0875, 1.625), (.0625, 2.0), (.025, 2.05), (-.30, 2.05), (-.3625, 2.0), (-.375, .025), (-.3625, 0)]
        E = P[2:11]; v.poly(P, -.3375, .3375, body, 'x'); v.poly([(z * .985 - .004, y) for z, y in P[1:]], -.35, .35, body, 'x')
        for s in (-1, 1):      # sides: a sunk field with a thin line of light
            v.box(s * .3375, s * .35, .16, 1.94, -.30, -.02, body2); v.box(s * .3375, s * .35, .16, .62, -.02, .26, body2); [v.box(s * .3375, s * .35, y, y + q, -.30, -.02, glow2) for y in (.16, 1.9275)]
        # the shining edges: chrome, light, chrome
        for s in (-1, 1): front([(z + .004, y) for z, y in E], s * .3125, CH, v=v); front([(z + .016, y) for z, y in E], s * .3275, glow, v=v); front([(z + .004, y) for z, y in E], s * .3275, glow, v=v); front([(z + .004, y) for z, y in E], s * .3425, CH, v=v)
        v.box(-.35, .35, 0, .05, -.36, .3125, RUB); v.box(-.30, .30, .05, .0625, .30, .3125, glow2)
        # belly: a lit name in a chrome frame
        v.box(-.30, .30, .1875, .4875, .3125, .3375, CH); v.box(-.2875, .2875, .2, .475, .325, .3375, None, mode='cut'); v.box(-.2875, .2875, .20, .475, .3125, .325, BK); v.box(-.30, .30, .5375, .6125, .3125, .3375, body2); [v.box(x - .0125, x + .0125, .5625, .5875, .3375, .35, CD) for x in (-.27, .27)]; v.box(-.15, .15, .10, .15, .325, .3375, CD); v.box(-.1375, .1375, .1125, .1375, .325, .35, 'matt #08080a')
        # the great screen in its frame
        with v.at(0, 1.25, .095, rx=-6.5):
            v.box(-.325, .325, -.375, .375, -.03, .022, body2); v.box(-.3125, .3125, -.3625, .3625, -.02, .034, CH); v.box(-.2875, .2875, -.3375, .3375, -.045, .06, None, mode='cut'); v.box(-.2875, .2875, -.3375, .3375, -.075, -.045, 'matt #050506')
            for s in (-1, 1): v.box(s * .30, s * .3125, -.33, .33, .022, .034, glow)
        # the lit head
        with v.at(0, 1.8125, .088, rx=-4.5):
            v.box(-.325, .325, -.2, .2, -.05, .016, CH); v.box(-.3, .3, -.1775, .1775, -.01, .05, None, mode='cut'); v.box(-.3, .3, -.1775, .1775, -.03, -.012, 'matt #050506')
        # the deck: five lit keys and the great red one
        with v.at(0, .812, .29, rx=24):
            v.box(-.325, .325, -.02, .004, -.125, .115, BK)
            for i, x in enumerate((-.25, -.1625, -.075, .0125, .10)): v.box(x - .0375, x + .0375, 0, .014, .02, .075, CH); v.box(x - .025, x + .025, 0, .027, .03, .065, 'soft #ffcf62' if i == 4 else 'soft #eef2f8')
            v.lathe([(.066, 0), (.066, .02), (.056, .026)], .235, .03, CH); v.lathe([(.048, .0), (.048, .040), (.03, .046)], .235, .03, 'soft #e8281e')
            v.box(-.29, -.13, 0, .014, -.085, -.03, RUB); v.box(-.26, -.16, .01, .024, -.065, -.05, 'soft #36d06a'); v.box(-.02, .10, 0, .014, -.085, -.03, CD); v.box(.005, .075, .01, .016, -.065, -.055, 'matt #050506')
        v.box(-.325, .325, .7125, .7625, .3875, .4125, RUB); v.box(-.325, .325, .70, .7125, .3875, .4125, CH)
        # crown and lamp
        v.box(-.25, .25, 2.05, 2.0875, -.15, -.05, body2); v.box(-.25, .25, 2.05, 2.0625, -.05, -.0375, glow); v.cyl(0, -.10, 2.0875, 2.10, .075, c=CH); v.cyl(0, -.10, 2.10, 2.1875, .058, c=glow); v.cyl(0, -.10, 2.1875, 2.2, .075, c=CH); v.cyl(0, -.10, 2.2, 2.2125, .05, c=CH); v.box(-.20, .20, .85, 1.40, -.3875, -.375, CD)
        v.old(name, sharp)
    return f


for i_, (a_, b_, g_, h_) in enumerate((('lacquer #17181c', 'lacquer #2b1712', 'soft #ff7a2a', 'soft #ffb050'), ('lacquer #0f1f26', 'lacquer #17323b', 'soft #25c7d6', 'soft #7be6ee'), ('lacquer #17122a', 'lacquer #251d42', 'soft #8f5bff', 'soft #c08cff'), ('lacquer #0d1a14', 'lacquer #163022', 'soft #34d46a', 'soft #a8f07c'))):
    thing(f'slot_{i_ + 1}', cell=.0125, seed=i_ + 1, far='half')(slots(f'slot_{i_ + 1}', a_, b_, g_, h_))
