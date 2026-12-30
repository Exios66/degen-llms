"""The arena on a fight night in cubes: the ring under a cube of screens, stands on three sides with a deck above them that goes round the corners, red against blue; north the stage with its tunnel and flames; south turnstiles, two gloves that punch, belts, popcorn and shirts.
The plan is the walk's (../../world/export-plan.mjs); the upper deck lies outside it."""
import math
import numpy as np
import masonry
import ornament as orn
from cubes_arena import *
from cubes_book import floods

X0, Z0, X1, Z1 = 2, 2, 28, 28; Y0 = 4.2; ROOF = 9.0; ROWS = 4; BACK = ROWS * .8 - .02; EAST = 13.85; WEST = 20.2; CX, CZ = 15, 12.1
FLOOR = ['a_black', 'a_red', 'a_reddim', 'a_blue', 'a_bluedim', 'a_gold', 'a_cream', 'a_plum']


def build(R):
    import shapes; shapes.letters.simple = .26
    R.volume = (2.6, 2.6, 27.4, 27.6, 2.08, [.4, 1.3, 2.8, 5.0]); R.layers = {'always': dict(spp=24)}; R.look = 'always'; R.world = None; R.cubes = True; R.even = True; R.cell = 60; R.chunk = 18.; R.coarse = dict(least={}, flat=(), twice=dict(deck=(3, None))); R.extra['materials'] = INKS
    R.extra['grade'] = {'contrast': 1.24, 'sat': 1.08, 'bloom': .18}; R.extra['deep'] = [.5, 2.0]; R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}; box_ = ((X0, 0, Z0), (X1, ROOF, Z1)); R.probes = [((15, 2.2, 23.5), *box_), ((15, 2.2, 7.4), *box_), ((7.6, 2.0, 16.5), *box_), ((22.4, 2.0, 16.5), *box_)]
    R.camera = dict(roof=ROOF - .3, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.012, walls=[X0, X1, Z1 - .09]); R.signed = ['casino_floor_south', 'convention_center']; R.seats = []
    R.keep = ['boxingRing:live:0', 'roundCard:live:0', 'walkoutParty:live:0', 'arenaTruss:live:0', 'lightTower:live:0', 'arenaBowl:live:0', 'arenaGlove:live:0.05', 'turnstile:live:0', 'punchMachine:live:0.025', 'popcornGeyser:live:0.05', 'fanBanner:live:0']
    R.views = dict(game=((15, 2.9, 27.7), (15, 2.5, 12), 46), ring=((15, 2.9, 23), (15, 2.1, 12), 46), nw=((9.5, 2.9, 17), (6.5, 2.7, 4), 50), ne=((20.5, 2.9, 17), (24, 2.7, 4), 50), west=((9, 2.9, 24), (4, 2.2, 14), 54), merch=((6.5, 2.7, 27.6), (5, 1.5, 20), 52), food=((23.6, 2.7, 27.6), (25, 1.5, 20), 52), tunnel=((24, 2.7, 22), (25, 1.5, 14), 50), south=((15, 3.2, 27.8), (13, 1.2, 20), 56), plan=((15, 34, 15.1), (15, 0, 15), 54))
    H = R.hall = masonry.Hall((-1.6, -.3, -1.6), (31.6, 9.2, 29.6)); H.seeds = [(15, 1.5, 18)]; H.roof = ROOF; T = arena(H); H.fields[''] = {'cut': 0}
    shell(R, H, T); ground(R, H, T); bowl(R, H, T); middle(R, H, T); stage(R, H, T); concourse(R, H, T); roofwork(R, H, T)


def shell(R, H, T):
    W_ = T.hallwall
    for a, b in (((X0, 0, Z0), (X1, ROOF, Z1)), ((14, 0, 28), (17, 2.6, 29.4)), ((28, 0, 14), (29.4, 2.6, 17))): H.carve(a, b, W_, .15)
    # low walls of the concourse: panels in red and blue between pilasters, a gold line, a dark skirting
    def dado(w, u0, u1, L_):
        a, b = q_(u0), q_(u1); w.cells(a, 0, 0, b, 6, 2, T.c_black1); w.cells(a, 120, 0, b, 122, 2, T.gold1); n = max(1, round((b - a) / 72)); [w.panel(a + round((b - a) * i / n) + 4, 10, a + round((b - a) * (i + 1) / n) - 4, 114, [(1, 1, T.gold1), (2, 0, None), (0, 0, L_)]) for i in range(n)]
    dado(H.wall(2, 0, 28, 90), 0, 7.7, T.c_red1); dado(H.wall(28, 0, 17.1, -90), 0, 10.9, T.c_blue1)
    H.box(27.9, 0, 13.88, 28.05, 2.75, 14.0, T.gold1); H.box(27.9, 0, 17.0, 28.05, 2.75, 17.12, T.gold1); H.box(27.9, 2.6, 13.88, 28.05, 2.75, 17.12, T.gold1)
    lintel(R, 1.8, 28.2, ROOF, 27.44)
    # posters over the panels
    for (x, z, r, c, t) in ((2, 25.9, 90, 'c_red1', [('SULLIVAN', .36, 0xffffff), ('THE SPREAD', .20, 0xffd98a), ('41 wins, 3 covers', .15, 0xffe8d0)]), (28, 20.4, -90, 'c_blue1', [('PETE', .52, 0xffffff), ('PARLAY', .24, 0xffd98a), ('all or nothing: nothing', .14, 0xdce8ff)]), (28, 25.6, -90, 'c_plum1', [('NEXT WEEK', .26, 0xffd98a), ('Hygienists', .30, 0xffffff), ('ON ICE', .30, 0xffffff)])):
        w = H.wall(x, 3.35, z, r); w.cells(-50, 0, 0, 50, 64, 3, getattr(T, c)); w.frame(-51, -1, 51, 65, 2, 4, T.gold1); k = .10 if r > 0 else -.10; lines(R, t, x + k, 4.62, z, r, 2.2, depth=.03, gap=.30, cut=0); R.lamp('area', at=(x + k * 6, 5.4, z), to=(-k * 6, -1, 0), power=9, size=(.2, 2.0), color=(1, .84, .62)); H.box(min(x, x + k * 6.2), 5.40, z - 1.0, max(x, x + k * 6.2), 5.45, z + 1.0, T.steel1)


def ground(R, H, T):
    H.box(X0 - .2, -.3, Z0 - .2, 29.6, 0, 29.6, T.black); G = Ground(H, (1.8, 1.8, 29.6, 29.6), FLOOR); X, Z, on = G.X, G.Z, G.on; every = on(-9, -9, 99, 99); G.paint(every, 'a_black'); r = np.hypot(X - CX, Z - CZ); a = np.degrees(np.arctan2(X - CX, Z - CZ)); up = Z < 19.95; ray = np.floor(np.mod(a, 360) / 10).astype(int) % 2; fade = r > 8.6 + .9 * np.sin(np.radians(a * 18))
    for s, c in ((X < CX, 'red'), (X >= CX, 'blue')): G.paint(up & s & (ray == 1), f'a_{c}'); G.paint(up & s & (ray == 1) & fade, f'a_{c}dim'); G.paint(up & s & (ray == 0) & (r < 8.6), f'a_{c}dim')
    G.paint(up & (np.abs(r - 5.55) < .10), 'a_gold'); G.paint(up & (np.abs(r - 5.85) < .04), 'a_gold'); G.paint(up & (np.abs(r - 7.9) < .05), 'a_cream')
    south = Z > 20.05; lane = np.mod(X + .45 * (Z - 20), 2.2) < 1.1
    for s, c in ((X < 13.8, 'red'), (X > 17.2, 'blue')): G.paint(south & s, f'a_{c}'); G.paint(south & s & lane & ((Z < 21.4) | (Z > 27.3)), f'a_{c}dim'); G.paint(south & s & (np.abs(Z - 21.45) < .05), 'a_gold'); G.paint(south & s & (np.abs(Z - 27.25) < .05), 'a_gold')
    G.paint((np.abs(Z - 20) < .06), 'a_gold'); G.paint(south & (X > 13.8) & (X < 17.2), 'a_plum'); G.paint(south & ((np.abs(X - 13.8) < .06) | (np.abs(X - 17.2) < .06)), 'a_gold')
    P = [(math.sin(k * math.pi / 5) * (.52 if k % 2 == 0 else .22), -math.cos(k * math.pi / 5) * (.52 if k % 2 == 0 else .22)) for k in range(10)]
    for i, t in enumerate(('ALMOST COVERED', 'RETIRED TWICE', 'WON ON PAPER', 'GOOD HAIR')): z = 22.0 + i * 1.5; G.paint(orn.inside([(15.5 + p, z + q) for p, q in P], X, Z), 'a_gold'); flatwords(R, t, 15.5, z + .72, .19, 0, 0xf6dfae, y=.006)
    with H.group('floor', mirror=.36, cut=0, light=4): G.lay(T)
    flatwords(R, 'SULLIVAN', 9.3, 25.4, 1.35, 0, 0xfff0d8, y=.006); flatwords(R, 'PETE', 21.0, 26.0, 1.5, 0, 0xfff0d8, y=.006); flatwords(R, 'RED CORNER · THE SPREAD', 9.3, 26.55, .32, 0, 0xffd98a, y=.006); flatwords(R, 'BLUE CORNER · PARLAY', 21.0, 27.0, .30, 0, 0xffd98a, y=.006)


def bowl(R, H, T):
    lowstand(R, H, T, 6.7, 3.9, 0, 10, 4, 'red', 2, 'stand_nw'); lowstand(R, H, T, 23.3, 3.9, 0, 10, 4, 'blue', 5, 'stand_ne'); lowstand(R, H, T, 3.9, 13.2, 90, 13, 4, 'red', 9, 'stand_w'); lowstand(R, H, T, 26.1, 10, -90, 8, 4, 'blue', 4, 'stand_e')
    deck(R, H, T, (X0, Z0, X1), Y0, rows=ROWS, ends=(WEST, EAST), seed=11); rail(H, T, (X0, Z0, X1), Y0, (WEST, EAST))
    # doors in the wall between the stands and the deck: warm light behind them, a number over each
    with H.group('mouths', cut=0):
        for x, r, z, n, c in ((6.7, 0, 2, 'SECTION 101', 'red'), (23.3, 0, 2, 'SECTION 119', 'blue')): w = H.wall(x, 2.55, z, r); w.cells(-60, 0, 0, 60, 34, 2, T.c_red1 if c == 'red' else T.c_blue1); w.frame(-61, -1, 61, 35, 2, 3, T.gold1); fit(R, n, x, 2.98, z + .07, 0, .34, 2.7, mat='glow_letters', c=None, cut=0)
        for z, r, x, n, c in ((13.2, 90, 2, 'RED CORNER', 'red'), (10, -90, 28, 'BLUE CORNER', 'blue')): w = H.wall(x, 2.55, z, r); w.cells(-60, 0, 0, 60, 34, 2, T.c_red1 if c == 'red' else T.c_blue1); w.frame(-61, -1, 61, 35, 2, 3, T.gold1); fit(R, n, x + (.07 if r > 0 else -.07), 2.98, z, r, .34, 2.7, mat='glow_letters', c=None, cut=0)
    # names in light over the last row
    k = dict(mat='glow_letters', c=None, cut=0); fit(R, 'ULTRA ARENA', 15, 8.05, Z0 - BACK, 0, .95, 9.5, depth=.05, **k); fit(R, 'SUNK COST JEWELERS', 5.2, 7.95, Z0 - BACK, 0, .42, 6.4, depth=.04, **k); fit(R, 'LAST CALL AIRLINES', 24.8, 7.95, Z0 - BACK, 0, .42, 6.4, depth=.04, **k); fit(R, 'THE HOUSE ALWAYS GOES THE DISTANCE', X0 - BACK, 7.95, 11, 90, .42, 11, depth=.04, **k); fit(R, 'BET WITH YOUR HEAD', X1 + BACK, 7.95, 8, -90, .42, 8, depth=.04, **k)
    red, blue, soft = (1, .42, .40), (.42, .58, 1), (1, .84, .70)
    def bar(x, z, r, to, c, power, wide=1.8):
        w = H.wall(x, 8.5, z, r); n = q_(wide / 2); w.cells(-n, 0, -4, n, 7, 4, T.c_black1); [w.cells(u, 1, 4, u + 8, 6, 5, T.g_red1 if c is red else T.g_cyan1 if c is blue else T.g_sun1) for u in range(-n + 2, n - 8, 12)]; a = math.radians(r); R.lamp('area', at=(x + .16 * math.sin(a), 8.52, z + .16 * math.cos(a)), to=to, power=power, size=(wide, .15), color=c)
    with H.group('washes', cut=0):
        for i in range(7): x = 3.2 + i * 3.93; bar(x, 3.6, 180, (0, -.75, -1), (red if x < 13 else blue if x > 17 else soft) if i % 2 == 0 else soft, 48)
        for i in range(4): bar(3.6, 5.5 + i * 4.2, -90, (-1, -.75, 0), soft if i % 2 else red, 48)
        for i in range(3): bar(26.4, 4.6 + i * 3.7, 90, (1, -.75, 0), blue if i % 2 == 0 else soft, 48)
        for x in (4.4, 9.0, 21, 25.6): R.lamp('spot', at=(x, 8.3, 8.6), to=(0, -1.5, -1), power=170, angle=44, blend=.9, radius=.15, color=(1, .80, .66) if x < 15 else (.84, .88, 1)); H.box(x - .15, 8.2, 7.95, x + .15, 8.6, 8.8, T.c_black1); H.box(x - .10, 8.18, 8.43, x + .10, 7.95, 7.95, T.g_sun1)
        for z in (9.5, 13.5, 17.5): R.lamp('spot', at=(8.6, 8.3, z), to=(-1, -1.6, 0), power=170, angle=46, blend=.9, radius=.15, color=(1, .78, .66)); H.box(8.4, 8.2, z - .15, 8.8, 8.6, z + .15, T.c_black1); H.box(8.38, 8.18, z - .1, 8.4, 7.95, z + .1, T.g_sun1)
        for z in (8.2, 11.8): R.lamp('spot', at=(21.6, 8.3, z), to=(1, -1.6, 0), power=170, angle=46, blend=.9, radius=.15, color=(.82, .88, 1)); H.box(21.2, 8.2, z - .15, 21.6, 8.6, z + .15, T.c_black1); H.box(21.6, 8.18, z - .1, 21.62, 7.95, z + .1, T.g_white1)


def middle(R, H, T):
    ring_(R, H, T, CX, CZ); cubescreen(R, H, T, CX, CZ, 4.85, 7.05, up=8.8)
    # the square of trusses round the cube, floodlights on it
    with H.group('truss', cut=0):
        for s in (-1, 1): rig(H, T.steel1, (CX - 4.2, 7.9, CZ + s * 4.0), (CX + 4.2, 7.9, CZ + s * 4.0), step=1.2); rig(H, T.steel1, (CX + s * 4.2, 7.9, CZ - 4.0), (CX + s * 4.2, 7.9, CZ + 4.0), step=1.14); [H.box(CX + s * 4.2 - .0125, 8.1, CZ + t * 4.0 - .0125, CX + s * 4.2 + .0125, ROOF, CZ + t * 4.0 + .0125, T.steel1) for t in (-1, 1)]
        rig(H, T.steel1, (11.7, 5.06, 9.1), (18.3, 5.06, 9.1), .15, 1.1); [H.box(x - .0125, 5.2, 9.09, x + .0125, ROOF, 9.115, T.steel1) for x in (12, 18)]
    for s in (-1, 1):
        for t in (-1, 1): floods(R, T, CX + s * 2.9, 7.45, CZ + t * 4.15, 0, power=230, to=(-s * .42, -1, -t * .52))
        for t in (-1.6, 1.6): R.lamp('spot', at=(CX + s * 4.2, 7.6, CZ + t), to=(-s * .52, -1, 0), power=190, angle=56, blend=.8, radius=.2, color=(1, .93, .82)); H.box(CX + s * 4.2 - .2, 7.35, CZ + t - .2, CX + s * 4.2 + .2, 7.7, CZ + t + .2, T.c_black1); H.box(CX + s * 4.2 - .15, 7.325, CZ + t - .15, CX + s * 4.2 + .15, 7.35, CZ + t + .15, T.g_white1)
    for x, c in ((8.6, 'c_red'), (7.4, 'c_red')): ringseats(H, T, x, 12.1, 90, look=c)
    for x, c in ((21.4, 'c_blue'), (22.6, 'c_blue')): ringseats(H, T, x, 12.1, -90, look=c)
    ringseats(H, T, 9.6, 18.4, 180, look='c_red'); ringseats(H, T, 20.4, 18.4, 180, look='c_blue'); pressdesk(R, H, T, 15, 16.9); tower(H, T, 10.3, 7.4, 'mast_w'); tower(H, T, 19.7, 7.4, 'mast_e')
    for x in (10.3, 19.7): R.lamp('spot', at=(x, 4.0, 7.9), to=((15 - x) * .6, -.75, 4.6), power=120, angle=46, blend=.8, radius=.12, color=(1, .92, .80))


def stage(R, H, T):
    """from the changing rooms through the tunnel into the light: steps, a gate in red and blue, the tape of the fight above"""
    H.carve((14.0, .55, -1.4), (16.0, 2.75, 2.0), T.c_plum1, .10)
    with H.group('stage', cut=0):
        H.box(11.7, 0, 2.05, 18.3, .55, 4.6, T.stagefloor1); H.box(11.7, .50, 4.6, 18.3, .55, 4.625, T.g_sun1); H.box(14.0, .50, -1.4, 16.0, .55, 2.05, T.stagefloor1)
        for i in range(3): y = .15 + (2 - i) * .15; H.box(13.7, 0, 4.6 + i * .3, 16.3, y, 4.9 + i * .3, T.stagefloor1); H.box(13.75, y - .05, 4.9 + i * .3, 16.25, y - .025, 4.925 + i * .3, T.g_red1 if i % 2 else T.g_cyan1)
        for i in range(4):
            z = 1.6 - i * .85; L_ = T.g_red1 if i % 2 else T.g_cyan1; H.box(14.0, .55, z, 14.05, 2.75, z + .05, L_); H.box(15.95, .55, z, 16.0, 2.75, z + .05, L_); H.box(14.0, 2.70, z, 16.0, 2.75, z + .05, L_)
        H.box(14.0, .55, -1.4, 16.0, 2.75, -1.35, T.g_sun1)
        for s in (-1, 1):
            H.box(15 + s * 1.2 - .15, .55, 2.05, 15 + s * 1.2 + .15, 2.45, 2.55, T.c_plum1); H.box(15 + s * 1.2 - .05, .6, 2.55, 15 + s * 1.2 + .05, 2.40, 2.575, T.g_red1 if s < 0 else T.g_cyan1)
            for i in range(3): x = 15 + s * (1.75 + i * .52); H.box(x - .2, .55, 2.15, x + .2, 2.25 - i * .35, 2.45, T.c_red1 if s < 0 else T.c_blue1); H.box(x - .2, 2.2 - i * .35, 2.45, x + .2, 2.25 - i * .35, 2.475, T.gold1)
        H.box(13.6, 2.45, 2.05, 16.4, 2.65, 2.6, T.c_plum1); H.box(13.6, 2.65, 2.05, 16.4, 2.70, 2.625, T.gold1); H.box(11.6, 2.80, 2.25, 18.4, 5.75, 2.60, T.c_black1); H.box(11.5, 5.75, 2.2, 18.5, 5.90, 2.7, T.gold1); H.box(11.5, 2.70, 2.2, 18.5, 2.85, 2.7, T.gold1); [H.box(x - .025, 5.9, 2.4, x + .025, ROOF, 2.45, T.steel1) for x in (12.2, 17.8)]
    screen(R, T, 'fight_tape', 15, 4.30, 2.60, 0, 6.4, 2.6, d=.05, power=14, color=(1, .74, .66), frame=2, box_=False, cut=0); [flames(R, H, T, 15 + s * 2.6, .55, 4.2) for s in (-1, 1)]
    for i, z in enumerate((1.3, .2, -.9)): R.lamp('area', at=(15, 2.6, z), to=(0, -1, .2), power=9, size=(1.4, .2), color=(1, .62, .5) if i % 2 else (.6, .8, 1))
    for s in (-1, 1): R.lamp('spot', at=(15 + s * 2.4, 6.6, 7.0), to=(-s * .5, -1.35, -1), power=190, angle=46, blend=.8, radius=.12, color=(1, .86, .74)); H.box(15 + s * 2.4 - .15, 6.5, 6.9, 15 + s * 2.4 + .15, 6.85, 7.2, T.c_black1); H.box(15 + s * 2.4 - .025, 6.85, 7.0, 15 + s * 2.4 + .025, 7.8, 7.05, T.steel1)


def concourse(R, H, T):
    for i, x in enumerate((10.5, 12.5, 14.5, 16.5, 18.5)): gate(H, T, x, 20.5, i)
    glovestand(R, H, T, 8.4, 20.7, 'red'); glovestand(R, H, T, 20.6, 20.7, 'blue'); P = lambda w: (w.o + H.lo) * CELL
    # shirts, caps and gloves; popcorn, sausages and what they cost
    w, n = fascia(R, H, T, 4.7, 22.6, 5, 2.8, 'FIGHT MERCH', 'c_red1', 'merch'); w.cells(-92, 40, 0, 92, 41, 5, T.gold1); w.cells(-92, 92, 0, 92, 93, 5, T.gold1); names = ('red', 'white', 'blue', 'yellow', 'navy', 'orange')
    for r in range(2): [art(w, 'tee', -75 + i * 30, 44 + r * 26, 1, 4, tint(T, names[(i + r * 2) % 6], names[(i + r * 2 + 1) % 6])) for i in range(6)]
    for i in range(5): p = 2.8 + i * .34; turned(H, p, .975, 23.62, [(0, .10, (.13, .09), G_(T, names[i])), (0, .025, .15, G_(T, names[i]))])
    for i in range(3): p = 5.2 + i * .42; ball(H, (p, 1.10, 23.62), (.12, .125, .14), T.c_red1 if i % 2 else T.c_blue1); H.box(p - .06, 1.18, 23.55, p + .06, 1.36, 23.68, T.c_red1 if i % 2 else T.c_blue1); H.box(p - .07, 1.33, 23.54, p + .07, 1.38, 23.69, T.c_white1)
    for i in range(4): H.box(6.45, .975 + i * .05, 23.5, 6.85, 1.02 + i * .05, 23.8, G_(T, names[i]))
    w, n = fascia(R, H, T, 25.3, 22.6, 5, 2.8, 'CONCESSIONS', 'c_blue1', 'food'); w.cells(-84, 40, 0, 84, 94, 2, T.c_navy1); w.frame(-85, 39, 85, 95, 1, 3, T.gold1); p = P(w); lines(R, [("TONIGHT'S DAMAGE", .19, 0xffd98a), ('POPCORN, STADIUM  $14', .135, 0xffffff), ('HOT DOG, UNDEFEATED  $17', .135, 0xffffff), ('NACHOS (CHEESE IS LEGAL)  $16', .135, 0xffffff), ('WATER, SPARKLING REGRET  $9', .135, 0xffffff)], p[0], 2.28, p[2] + .06, 0, 3.8, depth=.012, gap=.42, gives='food', cut=0)
    with H.group('food', cut=1, gives=1):
        x, z = 23.7, 23.6; H.box(x - .40, .975, z - .22, x + .40, 1.10, z + .22, T.c_red1); H.box(x - .36, 1.10, z - .18, x + .36, 1.32, z + .18, T.c_white1); g = np.random.default_rng(4); [ball(H, (x + g.uniform(-.3, .3), 1.32 + g.uniform(0, .06), z + g.uniform(-.13, .13)), (.05, .05, .05), T.c_yellow1 if i % 4 == 0 else T.c_white1) for i in range(34)]; H.box(x - .42, 1.62, z - .24, x + .42, 1.80, z + .24, T.c_red1); H.box(x - .42, 1.80, z - .24, x + .42, 1.825, z + .24, T.gold1); [H.box(x + a - .0125, 1.1, z + b - .0125, x + a + .0125, 1.62, z + b + .0125, T.gold1) for a in (-.375, .375) for b in (-.2, .2)]
        for i in range(6): turned(H, 24.45 + i * .19, .975, 23.52 + (i % 2) * .16, [(0, .22, (.055, .075), T.c_red1 if i % 2 else T.c_blue1), (.20, .22, .06, T.c_white1)])
        H.box(26.05, .975, 23.38, 27.35, 1.02, 23.82, T.steel1)
        for i in range(6): p = 26.2 + i * .2; H.box(p - .06, 1.02, 23.42, p + .06, 1.10, 23.78, T.kraft1); H.box(p - .03, 1.08, 23.38, p + .03, 1.14, 23.82, T.c_red1); H.box(p - .0125, 1.14, 23.42, p + .0125, 1.15, 23.78, T.c_yellow1)
    terminal(R, H, T, 10.4, 22.4, 'FIGHT BETS', 'Tap to bet', T.c_red1); terminal(R, H, T, 11.6, 22.4, 'FIGHT BETS', 'Tap to bet', T.c_red1); terminal(R, H, T, 19.2, 22.4, 'TICKETS', 'Upgrade seat', T.c_blue1)
    rollup(R, H, T, 27, 17.8, 'TONIGHT|SULLIVAN|VS PETE', 'twelve rounds|or a nap', 0xb3263e, 0x1a2f6a); rollup(R, H, T, 24.9, 17.8, 'NEXT WEEK|HYGIENISTS|ON ICE', 'one night only|for a reason', 0x17808a, 0x1a1450)
    putter(R)('potted_palm', (2.8, 26.8, 0), (27.2, 26.8, 90), (2.8, 20.6, 180)); beltcase(R, H, T, 10.4, 27.1); punch(R, H, T, 18.6, 24.6); popcorn(R, H, T, 25.4, 25.9)
    with H.group('bench', cut=0): x, z = 20.4, 26.9; H.box(x - 1.2, .375, z - .24, x + 1.2, .45, z + .24, T.walnut1); [H.box(x + s * 1.0 - .05, 0, z - .2, x + s * 1.0 + .05, .375, z + .2, T.gold1) for s in (-1, 1)]
    with H.group('poles', cut=0): [H.box(5.6 + s * 1.4 - .025, 0, 27.05, 5.6 + s * 1.4 + .025, 1.75, 27.10, T.walnut1) for s in (-1, 1)]
    # the way to the fair: arches one behind the other
    with H.group('archway', cut=1, gives=1):
        for i in range(4):
            x = 24.65 + i * .8; e = lambda Y, Z, a: np.hypot((Z - 15.5) / (1.5 + a), Y / (2.62 + a)); H.shape_(x - .10, 0, 13.7, x + .10, 2.85, 17.3, T.c_plum1, lambda X, Y, Z: (e(Y, Z, .11) < 1) & (e(Y, Z, -.03) >= 1)); H.shape_(x - .125, 0, 13.7, x - .10, 2.85, 17.3, T.g_red1 if i % 2 else T.g_cyan1, lambda X, Y, Z: (e(Y, Z, .04) < 1) & (e(Y, Z, 0) >= 1))
        H.box(24.4, 2.75, 14.3, 24.55, 3.20, 16.7, T.c_black1); H.wall(24.4, 2.75, 15.5, -90).frame(-48, 0, 48, 18, 1, 1, T.gold1)
        H.box(24.55, 2.70, 17.16, 27.2, 3.10, 17.28, T.c_black1); H.wall(25.875, 2.70, 17.28, 0).frame(-53, 0, 53, 16, 1, 1, T.gold1)
    fit(R, 'TO THE EXPO', 24.38, 2.975, 15.5, -90, .25, 2.1, mat='glow_letters', c=None, cut=0, gives='archway'); fit(R, 'TO THE EXPO →', 25.875, 2.90, 17.31, 0, .24, 2.4, mat='glow_letters', c=None, cut=0, gives='archway'); R.lamp('area', at=(26, 2.55, 15.5), to=(0, -1, 0), power=16, size=(2.0, .3), color=(1, .82, .70))


def roofwork(R, H, T):
    """pendant lamps over the concourse, loudspeakers, lines of light on the ceiling"""
    with H.group('pendants', cut=0):
        for i, x in enumerate((4.7, 9.9, 15.5, 20.6, 25.3)):
            for z in (21.9, 25.4): y = 6.0; drum(H, x, z, .50, .60, y, y + .20, T.gold1); drum(H, x, z, 0, .50, y + .025, y + .075, T.g_sun1); H.box(x - .0125, y + .2, z - .0125, x + .0125, ROOF, z + .0125, T.gold1); drum(H, x, z, 0, .5, y + .075, y + .125, T.c_black1); R.lamp('area', at=(x, y - .02, z), to=(0, -1, -.05), power=84, size=(.8, .8), color=(1, .82, .58))
    line_array(H, T, 9.6, 6.6, 8.6, 6, 'arr_w'); line_array(H, T, 20.4, 6.6, 8.6, 6, 'arr_e')
    with H.group('girders', cut=0):
        for z in (5.4, 9.8, 14.4, 19.0, 23.6): H.box(X0, ROOF - .30, z - .1, X1, ROOF, z + .1, T.roofdark)
        for x in (6, 11, 19, 24): H.box(x - .1, ROOF - .2, Z0, x + .1, ROOF, Z1, T.roofdark)
