"""The race and sports book in cubes: a stadium indoors. A wall of living screens over three betting counters, a roof of rings of light, a football field for a carpet, tiers of leather armchairs with small lamps,
cups behind glass, banners of champions, a horse in the air over red and white rails, a stable with its horses. The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import carpets, masonry
from cubes_book import *
from main_resort import tiles, rug, leather

H_ = 5.9; X0, X1, Z0, Z1 = 2, 28, 2, 28; HALL = (X0, Z0, X1, Z1); COUNTERS = ((10.9, 'Predictions', (.30, .86, 1.), 'ice1'), (15, 'Sports Bets', (1., .72, .30), 'amber1'), (19.1, 'Racing', (.36, 1., .52), 'jade1'))


def build(R):
    R.volume = (2.6, 2.6, 27.4, 27.6, 2.07, [.4, 1.3, 2.7, 5.0]); R.world = None; R.cubes = True; R.even = True; R.extra['materials'] = {k: dict(v) for k, v in MATS.items()}; R.coarse = dict(least=dict(horse=2, stable=2), flat=('rugs',), twice={'ceiling': (2, None)})
    R.look = 'always'; R.extra['grade'] = {'contrast': 1.32, 'sat': 1.28, 'bloom': .16}; R.layers = {'always': dict(spp=24, gain=np.array([1.34, 1.12, 1.16]))}      # the pitch throws green on everything: its cast taken out
    R.extra['deep'] = [.5, 2.0]; R.white = (2.06, 1.88, 1.76); R.cell = 60; box_ = ((X0, 0, Z0), (X1, H_, Z1)); R.probes = [((15, 2.4, 11), *box_), ((15, 2.4, 21), *box_), ((6, 2.2, 14), *box_), ((24, 2.2, 14), *box_)]
    # parts: by the door in the east the eye looks past the pillar into the hall
    R.camera = dict(roof=H_ - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09], upright=-.6, parts=[[[21.5, 0, 31, 31], dict(max=[24.5, 36], margin=-1.2, turn=-16)]]); R.signed = ['main_resort']; R.seats = []; R.keep = []
    R.views = dict(game=((15, 2.9, 24.4), (15, 2.0, 15), 46), wall=((15, 2.9, 18.2), (15, 2.4, 6), 46), west=((7, 2.9, 23.5), (7, 2.2, 14), 46), east=((23, 2.9, 23.5), (23, 2.2, 14), 46), horse=((7, 2.9, 31), (6.8, 2.0, 22), 46), stable=((23, 2.9, 31), (23.2, 2.0, 22), 46), lounge=((15, 2.9, 32), (15, 2.0, 23), 46), door=((23.5, 2.9, 24), (24.5, 2.0, 16), 46), counter=((11, 2.9, 14.4), (11, 2.0, 5), 46), plan=((15, 25, 15.1), (15, 0, 15), 60), up=((15, 1.7, 22), (15, 5.4, 12), 60))
    H = R.hall = masonry.Hall((.8, -.2, .8), (30.2, 7.6, 29)); H.seeds = [(15.5, 2, 18.5)]; T = book(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); roof(R, H, T); ground(R, H, T); screens_(R, H, T); counters(R, H, T); seats(R, H, T); horses(R, H, T); south(R, H, T)


def shell(R, H, T):
    H.carve((X0, 0, Z0), (X1, H_, Z1), T.night); H.box(X0 - .1, 0, Z1, X1 + .1, H_, Z1 + .1, T.night); W = H.walls(HALL); n, w, e, s = (W[k][0] for k in 'nwes'); un = lambda x: x - X0; uw = lambda z: Z1 - z; ue = lambda z: z - Z0
    clubwall(R, T, n, 0, 26, H_, top=5.45, lit=.25); clubwall(R, T, w, 0, 26, H_, lit=.30); clubwall(R, T, e, 0, ue(13.6), H_, lit=.30); clubwall(R, T, e, ue(17.4), 26, H_, lit=.30); clubwall(R, T, s, 0, 26, H_, slats=False, lit=0)
    for z in (4.2, 8.4, 14.4, 17.0, 21.4, 25.6): fin(R, T, w, uw(z), H_)
    for z in (4.2, 6.9, 12.4, 18.6, 22.0, 25.6): fin(R, T, e, ue(z), H_)
    # the way to the casino floor
    H.carve((X1, 0, 13.9), (X1 + 1.15, 3.3, 17.1), T.mahogany); w_ = H.wall(X1, 0, 15.5, -90); w_.cells(q_(-1.9), 0, 0, q_(1.9), q_(H_) - 6, 1, T.night, 'empty'); archway(H, T, w_, -1.6, 1.6, 3.0, 1.1); leather(R, H, T, H.wall(X1 + 1.15, 0, 15.5, -90), 2.6, 2.6); R.lamp('area', at=(X1 + .55, 3.0, 15.5), power=6.5, size=(.7, 2.6), color=GLOW)
    sign(R, T, 'Casino Floor', X1 - .16, 4.35, 15.5, -90, 3.5, .66, T.black1, .34, .12, both=False, tone=(1., .84, .54))
    for k, (z, r) in enumerate([(6.3, 90), (15.7, 90), (19.2, 90), (23.5, 90), (5.55, -90), (20.3, -90), (23.8, -90)]): x = X0 if r == 90 else X1; a = 1 if r == 90 else -1; banner(H, T, H.wall(x, 0, z, r), 0, 4.05, TEAMS[k % 6], 1.05, 4); R.lamp('spot', at=(x + a * 1.1, 5.3, z), to=(-a * .55, -1, 0), power=14, angle=50, blend=.9, radius=.08, color=WARM)


def roof(R, H, T):
    with H.group('ceiling', cut=0):
        H.box(X0 - .1, H_, Z0 - .1, X1 + .1, H_ + .1, Z1 + .1, T.night); top = rings(R, T, 15, 13.4, 11.6, 9.4, H_); H.blunt(X0 - .1, H_ + .05, Z0 - .1, X1 + .1, top + .1, Z1 + .1)
        for z in (24.0, 26.4): H.box(X0, H_ - .05, z - .1, X1, H_, z + .1, T.walnut1); H.box(X0, H_ - .075, z - .0125, X1, H_ - .05, z + .0125, T.ice1)
    for x, z, r in ((X0 + .45, 12.6, 90), (X1 - .45, 12.6, -90), (X0 + .45, 19.2, 90), (X1 - .45, 20.3, -90)): a = 1 if r == 90 else -1; floods(R, T, x, 5.35, z, r, 26, (a * .9, -1, 0))
    with H.group('cube', cut=0, mirror=0):      # the board over the field, a side for everybody
        x, z, y = 15, 15.3, 4.95; H.box(x - .98, y - .48, z - .98, x + .98, y + .48, z + .98, T.black1); [screen(R, T, m, x + a * .98, y, z + b * .98, r, 1.75, .78, .05, 1.0, (.7, .85, 1), 2) for m, a, b, r in (('score', 0, 1, 0), ('score', 0, -1, 180), ('score', 1, 0, 90), ('score', -1, 0, -90))]; H.ring((x - .98, z - .98, x + .98, z + .98), y - .53, y - .48, .05, T.gold1); [H.box(x + a * .7 - .0125, y + .48, z + b * .7 - .0125, x + a * .7 + .0125, H_ + 1.0, z + b * .7 + .0125, T.steel1, 'empty') for a in (-1, 1) for b in (-1, 1)]
    with H.group('pennants', cut=0): pennants(H, T, X0 + .3, X1 - .3, 17.6, 5.55, .55); pennants(H, T, X0 + .3, X1 - .3, 22.4, 5.55, .55)
    for x in (6, 15, 24): R.lamp('area', at=(x, 4.6, 27.6), to=(0, -.4, -1), power=13, size=(7.5, .5), color=WARM)
    for x, z, p in ((15, 21.5, 34), (6.8, 23.6, 34), (22.6, 22.6, 34), (6.3, 9.6, 22), (15, 9.6, 22), (23.7, 9.6, 22), (6.3, 12.8, 22), (15, 12.8, 22), (23.7, 12.8, 22), (6.3, 16, 20), (15, 16.2, 22), (24.5, 15.6, 22), (10.4, 18.4, 18), (19.6, 18.4, 18), (15, 25.4, 24)): R.lamp('spot', at=(x, 5.7, z), power=p * 1.7, angle=50, blend=.9, radius=.1, color=WARM)


def ground(R, H, T):
    n, m = int(26 / .05), int(26 / .05); X, Z = np.meshgrid(X0 + (np.arange(n) + .5) * .05, Z0 + (np.arange(m) + .5) * .05, indexing='ij'); i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); stone = (X > 6) & (X < 24) & (Z > 6) & (Z < 10); wood = ~stone
    with H.group('floor_dark', mirror=.16, cut=0):
        e = carpets.edge(stone); F = np.zeros((n, m), int); F[stone & ((e == 2) | (e == 3))] = 1; F[stone & star5(np.mod(i, 40) - 20, np.mod(j, 40) - 20, 7) & (e > 6)] = 1; tiles(H, F, [T.black, T.goldstone], X0, Z0, stone)
        # planks in a herringbone, a line of ebony round the room
        L, B = 24, 6; u, v = (i + j) // 1, (i - j); a = np.mod(u, 2 * L) < L; k = np.where(a, np.floor_divide(i, B), np.floor_divide(j, B)); P = (np.floor(dice(k, u // L, v // L, 5) * 3)).astype(int); P[(np.mod(np.where(a, i, j), B) == 0)] = 3; e = np.minimum(np.minimum(i, n - 1 - i), np.minimum(j, m - 1 - j)); P[e < 14] = 3; P[(e == 10) | (e == 4)] = 4
        tiles(H, P, [H.look([0x7a4a24, 0x86522a], rough=.42, vary=.06, coat=.35), H.look([0x965c30, 0xa26638], rough=.42, vary=.06, coat=.35), H.look([0xb07440, 0xbc7e48], rough=.42, vary=.06, coat=.35), T.ebony, T.goldstone], X0, Z0, wood)
        # where one comes in: black stone in a border of brass, stars like those before the counters, a large one in the middle
        a, b = 48, 68; u, v = np.meshgrid(np.arange(a), np.arange(b), indexing='ij'); e = np.minimum(np.minimum(u, a - 1 - u), np.minimum(v, b - 1 - v)); F = np.zeros((a, b), int); F[star5(np.mod(u + 6, 20) - 10, np.mod(v + 4, 20) - 10, 5) & (e > 8)] = 1; r = np.hypot(u - 22, v - 34); F[r < 21] = 0; F[(r > 19) & (r < 21) | (r > 16.5) & (r < 17.5)] = 1; F[star5(u - 22, v - 34, 15)] = 2; F[star5(u - 22, v - 34, 9.5)] = 1; F[(e == 3) | (e == 4) | (e == 6)] = 1; tiles(H, F, [T.black, T.goldstone, H.look([0x9a2430, 0xa42c38], speck([2, 1], 64), rough=.2, vary=.05)], 26.8, 13.8, np.ones((a, b), bool))
    with H.group('rugs', mirror=0, cut=0):
        w1 = lambda *c: [H.look([v], rough=.97, vary=.12) for v in c]; rug(H, field(468, 178).repeat(2, 0).repeat(2, 1), 15, 12.65, w1(0x1c5a30, 0x236838, 0xe8e6da, 0x7a1c26, 0x1c3468, 0xd2a044))
        def stars(w, d):
            i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); e = np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j)); u, v = np.mod(i - w // 2 + 22, 44) - 22 + .5, np.mod(j - d // 2 + 22, 44) - 22 + .5; q = np.mod((i - w // 2 + 22) // 44 + (j - d // 2 + 22) // 44, 2) == 0; C = np.zeros((w, d), int); C[star5(u, v, 15) & q] = 1; C[star5(u, v, 9) & q] = 0; C[star5(u, v, 11) & ~q] = 2; C[e < 10] = 3; C[(e == 8) | (e == 9) | (e < 2)] = 1; return C
        navy = w1(0x14213e, 0xb08a48, 0x3a5a8c, 0x5a1420); rug(H, stars(132, 88), 15, 21.9, navy); rug(H, stars(116, 72), 6.6, 23.6, navy)


def screens_(R, H, T):
    """the wall everybody looks at"""
    S = lambda *a, **k: screen(R, T, *a, **k); cold = (.72, .86, 1.); S('gridiron', 15, 3.92, Z0 + .10, 0, 10.0, 3.0, .10, 9, (.62, .95, .70), 4); S('ribbon', 15, 2.16, Z0 + .10, 0, 10.0, .28, .08, .8, (1, .8, .45), 2)
    for x, m, c in ((6.45, 'odds', (1, .86, .6)), (23.55, 'futures', (.6, .9, 1))): S(m, x, 3.12, Z0 + .10, 0, 5.7, 2.0, .10, 3.2, c, 3)
    for x, m, c in ((4.95, 'race', (1, .84, .62)), (7.95, 'hoops', (1, .78, .55)), (22.05, 'bout', (.95, .92, 1)), (25.05, 'tote', (.6, 1, .75))): S(m, x, 4.92, Z0 + .10, 0, 2.72, 1.12, .10, 1.8, c, 3)
    S('hoops', X0 + .10, 3.0, 11.4, 90, 4.4, 2.2, .10, 6, (1, .82, .60), 3); S('bout', X1 - .10, 3.0, 9.6, -90, 4.4, 2.2, .10, 6, (.95, .93, 1), 3)


def counters(R, H, T):
    H.box(9.0, 0, Z0 + .05, 21.0, .90, Z0 + .50, T.walnut1); H.box(9.0, .90, Z0 + .05, 21.0, .95, Z0 + .55, T.black1); n = H.wall(9, 0, Z0 + .5, 0); [n.panel(q_(i * .75) + 2, 5, q_((i + 1) * .75) - 2, 33, [(1, 1, T.line1)]) for i in range(16)]
    put(R, 'monitor', *[(x + a, 5.42, 180, .9, 1.10) for x, *_ in COUNTERS for a in (-1.45, 1.45)], lo=True)
    for i, (x, t, tone, look) in enumerate(COUNTERS):
        with H.group('desks', cut=1): cashdesk(R, T, x - 2.0, x + 2.0, 5.08, 5.80, t, tone, getattr(T, look))
    put(R, 'glasses', (11.3, 5.5, 10, 1, 1.10), model='glass_tumblers', lo=True)
    for x, s in ((5.6, 1), (24.4, 4)):
        with H.group(f'case_{s}', cut=1, gives=1): trophies(R, T, x, 4.6, 2.4, .62, name=f'case_{s}', seed=s)
    put(R, 'kiosk', (8.3, 7.1), (21.7, 7.1), cut=1)


def seats(R, H, T):
    for x in (6.3, 15, 23.7):
        for z, y in ((9.4, 0), (12.4, .15)) + (((15.4, .30),) if x < 7 else ()): 
            with H.group('tiers', cut=1): tier(R, T, x, z, y)
    P = ((12.9, 15.7), (15, 16.3), (17.1, 15.7)); put(R, 'cocktail_table', *P); put(R, 'glasses', *[(x, z, i * 70, .9, .80) for i, (x, z) in enumerate(P)], model='glass_tumblers', lo=True); put(R, 'bar_stool', *[(x + s * (.66 if z < 16 else .84), z + (.32 if z < 16 else -.06), -s * (115 if z < 16 else 92)) for x, z in P for s in (-1, 1)], lo=True, tint=(.16, .28, .55))
    with H.group('cart', cut=1, gives=1): snackcart(R, T, 20.8, 16.1)
    with H.group('slips', cut=1):
        x, z = 23.9, 15; H.box(x - .62, .36, z - .36, x + .62, .42, z + .36, T.walnut1); H.box(x - .64, .40, z - .38, x + .64, .425, z + .38, T.gold1); H.box(x - .60, .425, z - .34, x + .60, .4375, z + .34, T.black1); [H.box(x + a - .04, 0, z + b - .04, x + a + .04, .36, z + b + .04, T.walnut1) for a in (-.55, .55) for b in (-.29, .29)]; g = np.random.default_rng(5); paper = H.look([0xf4efe2], rough=.9, vary=.05, grain=1)
        for k in range(9): a, b = g.uniform(-.48, .42), g.uniform(-.26, .20); H.box(x + a, .4375, z + b, x + a + .10, .4625, z + b + .15, (paper, paper, T.cloth_sky1, T.cloth_red1)[int(g.integers(4))]); H.box(x + a + .025, .4625, z + b + .05, x + a + .075, .4625 + .0125, z + b + .075, T.black1)


def horses(R, H, T):
    with H.group('jumper', cut=1, gives=1, near=3, hide=past(6.6, 18.9, 2.7)):
        x, z = 6.6, 18.9; H.box(x - 2.4, 0, z - .28, x + 2.4, .82, z + .28, T.walnut1); H.box(x - 2.4, 0, z - .3, x + 2.4, .10, z + .3, T.black1); f = H.wall(x, 0, z + .28, 0); [f.panel(q_(-2.4 + i * .8) + 3, 7, q_(-1.6 + i * .8) - 3, 29, [(1, 1, T.line1), (2, 0, None), (None, 1, T.hide1)]) for i in range(6)]; H.box(x - 2.7, .82, z - .12, x + 2.7, 2.92, z + .12, T.black1); screen(R, T, 'jumping', x, 1.88, z + .12, 0, 5.1, 1.92, .06, 4, (.8, 1, .82), 3); sign(R, T, 'Show Jumping', x, 3.23, z, 0, 4.0, .62, H.look([0x0e3a24], rough=.5, vary=.04, grain=1), .33, .16, both=False, tone=(1., .84, .50))
    with H.group('horse', cut=1, gives=1, hide=past(6.6, 21.3, 1.7)):
        x, z = 6.6, 21.3; H.box(x - 1.7, 0, z - .92, x + 1.7, .125, z + .92, T.walnut1); H.box(x - 1.675, .125, z - .895, x + 1.675, .15, z + .895, H.look([0x2c7a3c, 0x358a46], speck([1, 1], 12), rough=.95, vary=.12, grain=1)); W = H.wall(x, 0, z + .92, 0); W.cells(-68, 4, 0, 68, 5, 1, T.gold1); fence(H, T, x + .12, z, 1.3, .52, .15); H.box(x - .16, .15, z - .16, x + .16, .20, z + .16, T.gold1); H.box(x - .10, .2, z - .05, x - .05, 1.40, z, T.black1); horse(H, T, x - .05, 1.52, z, 1, .96); R.lamp('spot', at=(x - .9, 5.0, z + 2.6), to=(.50, -1, -.78), power=74, angle=40, blend=.8, radius=.10, color=(1, .90, .74)); R.lamp('spot', at=(x + 2.2, 3.6, z + 2.2), to=(-.45, -.75, -.9), power=26, angle=46, blend=.8, radius=.10, color=(1, .86, .68)); words(R, 'Ride the round', x, .042, z + .925, 0, .085, .012, 'brass', wide=2.2)
    with H.group('stable', cut=1, gives=1, hide=past(23.6, 18.7, 3.0)): stable(R, T, 23.5, 18.7, 5.6, 1.5); sign(R, T, 'Mandalay Stables', 23.5, 2.72, 19.86, 0, 4.9, .62, T.ebony1, .33, .10, both=False, tone=(1., .82, .48))
    with H.group('tack', cut=1): tack(R, T, 21.2, 21.4)


def south(R, H, T):
    put(R, 'sofa_navy', (15, 20.6)); put(R, 'sofa_cognac', (12.55, 22.4, 90), (17.45, 22.4, -90)); P = ((14.4, 22.5), (15.7, 22.5)); put(R, 'cocktail_table', *P); put(R, 'glasses', *[(x, z, i * 90, .9, .80) for i, (x, z) in enumerate(P)], model='glass_tumblers', lo=True)
    with H.group('boxes', cut=1): divider(R, T, 8, 26.2, 4.0, 0, seed=1); divider(R, T, 22, 26.2, 4.0, 0, seed=4); divider(R, T, 15, 26.4, 2.6, 0, seed=7)
    put(R, 'ginger', (3.4, 24.6), (26.6, 24.6, 90), (11.6, 18.55, 140), (18.4, 18.55, 210), model='ginger_pot', lo=True); put(R, 'kentia', (2.5, 26.5, 0, .56), (26.5, 26.5, 90, .56), (2.5, 6.5, 160, .56), (26.5, 6.5, 220, .56), model='kentia_brass')
