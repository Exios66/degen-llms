"""What stands on the hotel's upper floors: beasts folded of towels, the ice machine, a lion balloon, room service under domes, an open suitcase, a minibar."""
import math
import numpy as np
from vkit import thing, grain, speck, pi, tau, string

TOWEL = ('cloth #f6f1e6', 'cloth #e4dac6', 'cloth #cfc2a8'); INK = 'lacquer #1d1a1c'; BRASS = 'gold #d9a650'; STEEL = 'steel #c9ced2'; WAL = grain('wood #4a2a1a', 'wood #553220', 'wood #5f3a26', ax='x', seed=3)
two = lambda s, f: [f(k) for k in (-1, 1)]


def eyes(v, x, y, z, r=.019): two(v, lambda k: v.ball(k * x, y, z, r, c=INK))


def mat(v, w=.30, d=.34): v.box(-w / 2, w / 2, 0, .025, -d / 2, d / 2, TOWEL[1], r=.02)


@thing('towel_elephant', cell=.0125, far='half')
def elephant(v):
    """towel folds: four rolled legs, a rolled trunk, wide ears"""
    for x in (-.10, .10):
        for z in (-.11, .09): v.cyl(x, z, 0, .19, .068, .062, TOWEL[0]); v.ring(.066, .010, x, .03, z, TOWEL[1]); v.ring(.064, .008, x, .12, z, TOWEL[1])
    v.ball(0, .27, -.02, .175, .135, .21, TOWEL[0]); v.box(-.178, .178, .235, .2475, -.24, .20, TOWEL[1], mode='paint'); v.ball(0, .42, .17, .125, .115, .115, TOWEL[0])
    two(v, lambda k: (v.poly([(k * .09, .33), (k * .27, .29), (k * .315, .42), (k * .25, .55), (k * .10, .52)], .125, .1625, TOWEL[0]), v.poly([(k * .13, .36), (k * .245, .34), (k * .275, .42), (k * .23, .50), (k * .13, .48)], .1625, .175, TOWEL[2])))
    v.tube([(0, .40, .27), (0, .28, .34), (0, .15, .36), (0, .09, .42), (0, .13, .485)], [.055, .050, .042, .036, .032], TOWEL[0]); [v.ring(r, .008, 0, y, z, TOWEL[1], ax='y') for y, z, r in ((.33, .315, .05), (.24, .345, .047), (.17, .358, .043))]; eyes(v, .062, .45, .272); v.box(-.0125, .0125, .30, .40, -.245, -.225, TOWEL[1])


@thing('towel_swan', cell=.0125, far='half')
def swan(v):
    v.ball(0, .13, -.02, .15, .13, .22, TOWEL[0]); two(v, lambda k: [v.poly([(-.18 - .02 * i, .10 + .055 * i), (.10 - .05 * i, .08 + .06 * i), (-.14 - .06 * i, .28 + .045 * i)], k * (.12 - .0125 * i), k * (.1625 - .0125 * i), TOWEL[i % 2], ax='x') for i in range(3)])
    v.tube([(0, .16, .14), (0, .30, .235), (0, .42, .20), (0, .53, .12), (0, .60, .15), (0, .585, .235)], [.062, .052, .046, .042, .044, .036], TOWEL[0]); v.tube([(0, .575, .235), (0, .548, .315)], [.026, .010], 'cloth #e08a3c'); eyes(v, .036, .605, .205, .014)
    for k in range(5): a = (k - 2) * .34; v.tube([(0, .17, -.20), (.13 * math.sin(a), .33, -.24 - .07 * math.cos(a))], [.035, .016], TOWEL[k % 2])


@thing('towel_rabbit', cell=.0125, far='half')
def rabbit(v):
    v.ball(0, .15, 0, .135, .15, .13, TOWEL[0]); v.box(-.137, .137, .10, .1125, -.14, .14, TOWEL[1], mode='paint'); v.ball(0, .35, .04, .098, .092, .092, TOWEL[0])
    two(v, lambda k: (v.tube([(k * .045, .42, .02), (k * .075, .56, .0), (k * .085, .68, -.015)], [.034, .038, .018], TOWEL[0]), v.tube([(k * .051, .46, .046), (k * .083, .63, .02)], [.013, .012], 'cloth #e9a6a0'), v.ball(k * .085, .035, .12, .048, .036, .08, TOWEL[0]), v.ball(k * .07, .20, .115, .036, .055, .036, TOWEL[1])))
    v.ball(0, .13, -.14, .05, c=TOWEL[1]); eyes(v, .042, .37, .122, .016); v.ball(0, .335, .134, .017, c='cloth #d98a86')


@thing('towel_cobra', cell=.0125, far='half')
def cobra(v):
    for i, (r, y) in enumerate(((.17, .05), (.135, .13), (.10, .20))): v.ring(r, .050, 0, y, -.02, TOWEL[i % 2])
    v.tube([(0, .20, -.10), (0, .33, -.07), (0, .47, -.01), (0, .56, .03)], [.05, .048, .046, .045], TOWEL[0]); v.poly([(-.05, .32), (-.155, .43), (-.145, .54), (-.06, .615), (.06, .615), (.145, .54), (.155, .43), (.05, .32)], -.035, .0125, TOWEL[0]); v.poly([(-.04, .37), (-.11, .44), (-.10, .53), (.10, .53), (.11, .44), (.04, .37)], .0125, .025, TOWEL[2])
    v.ball(0, .585, .05, .062, .045, .078, TOWEL[0]); eyes(v, .036, .605, .108, .014); v.box(-.0125, .0125, .5625, .575, .115, .175, 'cloth #c0303a')


@thing('towel_crab', cell=.0125, far='half')
def crab(v):
    v.ball(0, .13, 0, .19, .085, .135, TOWEL[0]); v.box(-.2, .2, .125, .1375, -.14, .14, TOWEL[1], mode='paint')
    two(v, lambda k: ([v.tube([(k * .14, .11, z), (k * .25, .13, z * 1.5), (k * .30, .012, z * 1.9)], [.026, .024, .014], TOWEL[1]) for z in (-.08, 0, .07)], v.tube([(k * .15, .13, .09), (k * .26, .18, .17), (k * .20, .25, .22)], [.034, .034, .04], TOWEL[0]), v.tube([(k * .20, .25, .22), (k * .25, .345, .215)], [.036, .012], TOWEL[0]), v.tube([(k * .19, .25, .225), (k * .145, .335, .215)], [.032, .012], TOWEL[0]), v.tube([(k * .055, .19, .08), (k * .06, .265, .10)], .014, TOWEL[1]), v.ball(k * .06, .28, .10, .024, c=INK)))


@thing('ice_machine', cell=.0125, far='half')
def ice(v):
    """a hotel ice maker: steel body, an open mouth full of ice, a blue lit head"""
    v.box(-.45, .45, .06, 1.80, -.36, .34, STEEL, r=.02); v.box(-.42, .42, 0, .06, -.32, .30, INK); v.box(-.4125, .4125, .12, .74, .34, .3625, 'steel #aeb6bc'); v.box(-.36, .36, .17, .69, .3625, .375, 'steel #c9ced2'); [v.box(-.30, .30, y, y + .0125, .375, .3875, 'steel #8f989e') for y in np.arange(.24, .64, .05)]
    v.box(-.4125, .4125, .78, 1.30, .34, .3625, 'steel #aeb6bc'); v.box(-.35, .35, .84, 1.25, .02, .3625, mode='cut'); v.box(-.35, .35, .84, 1.25, .0, .02, 'plastic #1b3f58'); v.box(-.35, -.3375, .84, 1.25, .0, .34, 'plastic #245a7a'); v.box(.3375, .35, .84, 1.25, .0, .34, 'plastic #245a7a'); g = np.random.default_rng(5)
    for i in range(150): x, z = g.uniform(-.31, .31), g.uniform(.04, .30); y = .85 + .13 * (1 - ((z - .04) / .26) ** 2) * g.uniform(.2, 1); s = .019; v.box(x - s, x + s, y, y + 2 * s, z - s, z + s, ('soft #bfe6f6', 'porcelain #e6f6fc', 'porcelain #a9d8ec')[i % 3 if i % 5 else 0])
    v.box(-.3375, .3375, .8375, .85, .02, .34, 'soft #9fd4ec'); v.box(-.35, .35, .8375, .90, .3375, .3625, 'steel #c9ced2'); v.box(-.05, .05, 1.10, 1.25, .16, .26, 'plastic #2c3136'); v.box(-.3375, .3375, 1.2375, 1.25, .06, .30, 'glow #cfeeff')
    v.box(-.4375, .4375, 1.36, 1.75, .34, .3625, 'lacquer #0f4c78'); v.box(-.4125, .4125, 1.3875, 1.725, .3625, .375, 'lacquer #14629a')
    for x, y, s in ((-.27, 1.555, 1.), (.27, 1.555, 1.)):      # a flake of snow left and right
        for k in range(3): a = k * pi / 3; v.tube([(x - .085 * s * math.sin(a), y - .085 * s * math.cos(a), .38), (x + .085 * s * math.sin(a), y + .085 * s * math.cos(a), .38)], .0095, 'soft #dff4ff')
        for k in range(6): a = k * pi / 3; [v.tube([(x + .05 * math.sin(a), y + .05 * math.cos(a), .38), (x + .08 * math.sin(a + e), y + .08 * math.cos(a + e), .38)], .008, 'soft #dff4ff') for e in (-.42, .42)]
    F = ('111 111 111', '010 100 100', '010 100 110', '010 100 100', '111 111 111')      # ICE, one letter three wide
    for r, row in enumerate(F):
        for l, w in enumerate(row.split()): [v.box(-.1375 + l * .10 + c * .025, -.1125 + l * .10 + c * .025, 1.4925 + (4 - r) * .025, 1.5175 + (4 - r) * .025, .375, .3875, 'glow #ffffff') for c in range(3) if w[c] == '1']
    v.box(.375, .425, 1.02, 1.10, .3625, .375, INK); v.box(.3875, .4125, 1.0625, 1.0875, .375, .3875, 'glow #58e08a')


@thing('lion_balloon', cell=.0125, far='half', tidy=None)
def lion(v):
    """a foil lion that floats under the ceiling, its string a hand too high"""
    O, Y = 'lacquer #d9772a', 'lacquer #f2b843'; y = 2.45
    for k in range(14): a = k / 14 * tau; v.ball(.25 * math.sin(a), y + .25 * math.cos(a), -.01, .082, .082, .065, c=(O, 'lacquer #c4601f')[k % 2])
    v.ball(0, y, 0, .235, .225, .115, Y); two(v, lambda k: (v.ball(k * .165, y + .195, .02, .062, .062, .04, Y), v.ball(k * .165, y + .195, .05, .034, .034, .02, 'lacquer #e58a5a'), v.ball(k * .08, y + .055, .10, .026, .036, .02, INK), v.box(k * .08 - .006 * k, k * .08 + .0125 * k, y + .065, y + .0775, .11, .125, 'lacquer #ffffff'), v.ball(k * .045, y - .065, .10, .062, .05, .035, 'lacquer #fbe3b4')))
    v.poly([(-.038, y - .005), (.038, y - .005), (0, y - .045)], .10, .1375, INK); v.poly([(-.03, y - .31), (.03, y - .31), (0, y - .21)], -.0125, .0125, O); string(v, [(0, y - .31, 0), (.05, y - .55, .02), (-.03, y - .80, -.01), (.02, 1.45, .02)], .005)


@thing('dome_cart', cell=.0125, far='half')
def cart(v):
    """room service: a table on wheels under white linen, two silver domes, toast, a rose, the bill"""
    L, F = 'cloth #f7f3ea', 'cloth #ddd4c2'; two(v, lambda k: two(v, lambda e: (v.cyl(k * .43, .17 + .0, .0, .0, .001, c=L), v.cyl(e * .24, .05, k * .42 - .0125, k * .42 + .0125, .05, c=INK, ax='x'))))
    v.box(-.50, .50, .10, .14, -.30, .30, BRASS); v.box(-.47, .47, .14, .76, -.27, .27, L); a = np.arange(-.45, .46, .09)
    for x in a: v.box(x - .0125, x + .0125, .14, .70, .27, .2825, F); v.box(x - .0125, x + .0125, .14, .70, -.2825, -.27, F)
    for z in np.arange(-.22, .23, .088): two(v, lambda k: v.box(k * .47, k * .4825, .14, .70, z - .0125, z + .0125, F))
    v.box(-.525, .525, .76, .785, -.325, .325, L); v.box(-.525, .525, .70, .76, .3125, .325, L); v.box(-.525, .525, .70, .76, -.325, -.3125, L); two(v, lambda k: v.box(k * .5125, k * .525, .70, .76, -.325, .325, L)); v.box(-.525, .525, .7125, .725, -.3375, .3375, 'cloth #b99552', mode='paint')
    for x, z, r in ((-.24, .02, .165), (.17, -.08, .135)): v.cyl(x, z, .785, .80, r + .03, c='porcelain #f8f5ee'); v.ball(x, .80, z, r, r * .82, r, 'chrome #dfe5ea', cut=lambda X, Y, Z: Y > .80); v.cyl(x, z, .80, .8125, r + .01, c=BRASS); v.ball(x, .80 + r * .84 + .02, z, .024, c=BRASS)
    v.cyl(.40, .14, .785, .90, .022, .03, 'porcelain #eef2f6'); v.tube([(.40, .88, .14), (.405, 1.05, .14)], .008, 'leaf #3d7a3c'); v.ball(.405, 1.075, .14, .038, .036, .038, 'petal #c42338'); v.ball(.405, 1.09, .14, .02, c='petal #e2505c'); v.ball(.43, .985, .14, .026, .009, .016, 'leaf #4b8e47')
    v.box(.08, .26, .785, .7975, .13, .27, 'leather #2b1c1a'); v.box(.0925, .2475, .7975, .81, .1425, .2575, 'paper #fbf7ec'); v.box(.11, .2225, .81, .8225, .20, .2125, 'gold #d9a650'); v.box(-.04, .035, .785, .87, .14, .25, 'steel #c9ced2'); [v.box(-.0375, .0325, .81, .91, z, z + .0125, 'cloth #c98b45') for z in (.15, .18, .21)]


@thing('open_case', cell=.0125, far='half')
def case(v):
    """a leather suitcase left open: eleven shirts, no trousers"""
    C, D = 'leather #7a4524', 'leather #54301a'; v.box(-.42, .42, 0, .22, -.02, .52, C, r=.02); v.box(-.395, .395, .05, .30, .005, .495, mode='cut'); v.box(-.395, .395, .025, .0375, .005, .495, 'cloth #c9ab7a')
    with v.at(0, .20, -.02, rx=-14): v.box(-.42, .42, 0, .54, -.16, 0, C, r=.02); v.box(-.395, .395, .025, .515, -.135, .03, mode='cut'); v.box(-.395, .395, .025, .515, -.1475, -.135, 'cloth #c9ab7a'); two(v, lambda k: v.box(k * .24, k * .27, .025, .515, -.135, -.1225, D)); v.box(-.36, .36, .06, .23, -.1225, -.085, 'cloth #b8976a')
    for k, x in enumerate((-.27, 0, .27)):
        for i in range(4 if k != 1 else 3):
            c = ('#5d86a8', '#f1ead9', '#b5404a', '#6f9a7a', '#e3b45c', '#34507a', '#f1ead9', '#8a5a86', '#d57a4a', '#3f8a8c', '#e9dfc8')[(k * 4 + i) % 11]; y = .05 + i * .05; v.box(x - .12, x + .12, y, y + .0375, .03, .47, 'cloth ' + c, r=.012)
        v.box(x - .0125, x + .0125, y + .0375, y + .05, .12, .45, 'cloth #ece4d2'); two(v, lambda e: v.poly([(x, .47), (x + e * .075, .45), (x + e * .03, .36)], y + .0375, y + .05, 'cloth #ffffff', ax='y'))
    two(v, lambda k: (v.box(k * .28, k * .33, 0, .23, .52, .5325, D), v.box(k * .29, k * .32, .12, .17, .5325, .545, BRASS))); v.box(-.07, .07, .10, .125, .52, .56, D)


@thing('minibar_fridge', cell=.0125, far='half')
def minibar(v):
    """a small walnut cupboard with a cold lit heart behind its open door side, bottles and a price list on top"""
    v.box(-.45, .45, .05, .92, -.34, .32, WAL); v.box(-.42, .42, 0, .05, -.30, .28, INK); v.box(-.475, .475, .92, .96, -.36, .36, 'marble #232024'); v.box(-.38, .38, .11, .86, -.20, .32, mode='cut'); v.box(-.38, .38, .11, .86, -.2125, -.20, 'soft #d6ecf4'); two(v, lambda k: v.box(k * .38, k * .3925, .11, .86, -.20, .30, 'plastic #dfe9ec')); v.box(-.38, .38, .84, .86, -.20, .30, 'glow #e8f7ff')
    for y in (.11, .36, .60): v.box(-.38, .38, y, y + .0125, -.20, .28, 'chrome #cfd6da')
    C = ('#2f6b45', '#8c2433', '#d79a2e', '#1f5f86', '#e2ddcf', '#a5552a')
    for s, y in enumerate((.1225, .3725, .6125)):
        for i in range(7):
            x = -.32 + i * .107; c = C[(i * 2 + s) % 6]; tall = .17 if (i + s) % 3 else .115; v.cyl(x, .18, y, y + tall * .62, .034, c='lacquer ' + c); v.cyl(x, .18, y + tall * .62, y + tall, .034 if tall < .12 else .013, .034 if tall < .12 else .013, 'lacquer ' + c); v.cyl(x, .18, y + tall * .25, y + tall * .45, .036, c='paper #f3ead2'); v.cyl(x, .18, y + tall, y + tall + .0125, .016 if tall > .12 else .03, c=BRASS)
    v.box(-.40, -.39, .10, .87, .32, .33, BRASS); v.frame = None
    for x, h, c in ((-.33, .27, '#7a3a1c'), (-.24, .25, '#2c5a3a'), (-.15, .29, '#e8dcc0')): v.cyl(x, -.12, .96, .96 + h * .6, .038, c='lacquer ' + c); v.cyl(x, -.12, .96 + h * .6, .96 + h, .014, c='lacquer ' + c); v.cyl(x, -.12, 1.0, 1.07, .0395, c='paper #f3ead2'); v.cyl(x, -.12, .96 + h, .975 + h, .018, c=BRASS)
    v.box(.10, .34, .96, .9725, -.02, .20, 'chrome #cfd6da'); [v.cyl(x, z, .9725, 1.06, .028, .034, 'porcelain #dbe8ec', hole=.022) for x, z in ((.16, .05), (.27, .12))]; v.box(-.04, .06, .96, 1.12, -.10, -.0875, 'paper #fbf6ea')


@thing('dress_shoe', cell=.0125, far='half')
def dress_shoe(v):
    """one left shoe of black leather, laces open, gold inside"""
    K = 'lacquer #1b181a'; v.poly([(-.05, -.15), (.05, -.15), (.055, -.02), (.065, .08), (.035, .16), (-.03, .16), (-.055, .08), (-.05, -.02)], 0, .0125, 'wood #6a4028', ax='y') if False else v.ball(0, .012, .07, .062, .014, .095, 'wood #6a4028'); v.box(-.042, .042, 0, .03, -.15, -.06, 'wood #4a2a1a'); v.ball(0, .035, .07, .058, .042, .092, K); v.box(-.044, .044, .025, .105, -.15, .02, K, r=.02); v.box(-.028, .028, .05, .12, -.13, -.01, BRASS); v.box(-.03, .03, .07, .0825, .02, .07, K); [v.box(-.03, .03, .085, .0975, z, z + .0125, TOWEL[2]) for z in (.02, .045)]
