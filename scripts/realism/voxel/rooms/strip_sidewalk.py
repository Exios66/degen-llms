"""Las Vegas Boulevard before Mandalay Bay in cubes: a porte cochere of gold sandstone between two wings, pools, a drive of brick, the wet road with its median and its neon, and the pavement on this side with waves of sea stone and a compass. The town all round is the ring of pictures strip_sidewalk; the plan is the walk's (../world/export-plan.mjs)."""
import math
import numpy as np
from shapes import quad, disc, at, letters, join, floor
from classic import lin
import masonry
from cubes_street import *

X0, X1, Z0, Z1 = -8, 38, -3.2, 35.2; FAR = (-62, 92); LAMP = (1, .80, .52); HOT = (1, .84, .62); PINK = (1, .10, .42); CYAN = (.10, .72, 1); AMBER = (1, .52, .10); D = .10
NEAR = 'z>27.6&g<26.4'      # the arch at the south end is not drawn while it stands between the eye and a guest north of it
LAMPS = [(x, 11.5) for x in (4.5, 8.5, 12.4, 17.6, 21.5, 25.5)] + [(x, 18.5) for x in (3.4, 12.4, 17.6, 26.4)]; BEYOND = [(-6, 11.5), (-14, 18.5), (-22, 11.5), (36, 11.5), (44, 18.5), (52, 11.5)]
TONES = ['ivory_pave', 'sand_pave', 'dark_pave', 'sea', 'gold', 'brick', 'brick2', 'coral', 'white_stone', 'asphalt', 'tar', 'puddle', 'line', 'yellow', 'kerbstone', 'redkerb', 'lawn', 'lawn2', 'lawn3', 'petal', 'soil', 'onyx', 'iron', 'gravel']


def build(R):
    R.world = dict(place='strip_sidewalk', bearing=302, gain=1.0); R.look = 'day_noon'; R.volume = (0, 0, 30, 32, 2.0, [.4, 1.4, 3.2, 6.0]); R.cell = 1000; R.chunk = 18.; R.cubes = True; R.sizes = {1: (512, 512)}; R.few = 34000
    R.layers = {'day_' + h: dict(spp=14) if h in ('dawn', 'morning', 'noon') else dict(spp=24, less=2) for h in ('noon', 'night', 'morning', 'gold', 'dusk', 'dawn')} | {'lamp_' + l: dict(spp=32, less=2) for l in ('windows', 'streets', 'floods', 'signs')}; R.layers['lamp_windows']['share'] = [[-40, 1], [0, .9], [6, .65], [31, .55]]; R.layers['day_gold']['gain'] = 2.4; R.layers['day_dusk']['gain'] = 1.7      # the tower's own shadow lies on the drive in the evening: the eye opens
    R.probes = [((15, 2.4, 11.4), (-40, 0, -14), (70, 40, 60))]; R.camera = {'open': True, 'round': True}; R.signed = ['registration_lobby', 'valet_garage', 'strip_luxor']; R.keep = ['stripTraffic', 'jetliner', 'birdFlock']; R.extra['grade'] = {'contrast': 1.24, 'bloom': .16}; R.extra['deep'] = [.5, 2.0]; R.extra['deepSun'] = .15; R.extra['road'] = {'y': -D}
    R.extra['city'] = {'sharp': True}; R.extra['clear'] = .7; R.extra['crowd'] = {'mirror': 10.5, 'small': .17, 'shade': 13, 'lost': .007}; R.extra['crossing'] = {'x': [7, 23], 'door': [[13.4, 1.5, 0], [15, 1.7, 0], [16.6, 1.5, 0]]}      # signs give way a little beside the guest too; what the pavement mirrors; one bus at a time before the doors
    R.views = dict(door=((13.6, 1.7, 3.4), (15.4, 1.8, -1.6), 62), house=((9.5, 1.8, 6.4), (6.2, 2.2, -1.6), 52), game=((15, 6.4, 37), (15, 2.2, 18), 46), drive=((15, 6.2, 22), (15, 2.4, 4), 46), front=((15, 1.7, 11.5), (15, 2.6, 0), 60), west=((20, 2.2, 22), (4, 1.4, 17), 52), east=((12, 2.6, 25), (27, 1.3, 16), 52), road=((2, 1.7, 19.6), (24, .8, 13.5), 46), top=((15, 26, 33), (15, 0, 14.5), 52), pool=((14.6, 2.6, 11.4), (8, .6, 4), 50), rose=((15, 5, 27.5), (15, 0, 21.5), 50), signs=((16, 2.6, 27), (24, 2.2, 14), 50))
    R.pure = True; R.under = [(x0 + .1, z0 + .1, x1 - .1, z1 - .1, h - .10, .45) for x0, z0, x1, z1, h in [(x - 3.5, 2.05, x + 3.5, 3.10, .5) for x in (8.5, 21.5)] + [(2.3, 14.2, 6.5, 15.0, .35), (7.3, 14.2, 12.5, 15.0, .35), (18.9, 14.2, 24.3, 15.0, .35), (8.9, 26.45, 13.1, 27.55, .40), (17.72, 26.45, 23.28, 27.55, .40)]]      # the earth of the beds
    H = R.hall = masonry.Hall((X0, -.5, Z0), (X1, 6.3, Z1)); H.box(X0, 0, Z0, X1, 6.3, Z1, None); H.seeds = [(15, 3, 9), (15, 3, 24)]; T = looks(H)
    ground(R, H, T); hotel(R, H, T); garden(R, H, T); signs(R, H, T); pavement(R, H, T); far(R); lights(R); plants(R); joint(H, T)


def pane(R, x0, y0, x1, y1, z, mat='glass', **k): R.add(mat, quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)), dens=0, **k)


def words(R, t, x, y, z, r=0, size=.2, depth=.03, mat='glow_sign', font='marc', c=None, lamp='lamp_signs', res=2, side=True, **k):
    """raised words; letters that burn have dark sides, or at an angle they run into each other"""
    cut = lambda faces: at(letters(t, size, depth, font, res=res, faces=faces), x, y, z, r); glow = mat.startswith('glow'); g = cut('front' if glow else 'all'); k.setdefault('mirror', 1 if glow and 'gives' not in k else 0); g = g if c is None else g.tint(lin(c)); R.add(mat, g, dens=0, **({'lamp': lamp} if glow else {}), **k)
    if glow and side: R.add('enamel', cut('side').tint(lin(0x5a3a1c)), dens=0, **k)


# ── ground ──
def ground(R, H, T):
    G = Ground(H, (X0, Z0, X1, Z1), TONES); on = G.on; X, Z = G.X, G.Z; BIG = 99; G.paint(on(-BIG, -BIG, BIG, BIG), 'lawn'); G.paint(np.mod(X * .8 + Z * .6, 2.4) < 1.2, 'lawn2'); G.paint(masonry.noise(X * .9, Z * 0, Z * .9, 77) > .55, 'lawn3')
    # ── the hotel's side
    walk = on(3.9, -4, 26.1, 6.9); G.slabs(walk, 'ivory_pave', 16, 'sand_pave', 'sea', (6, 8)); G.edge((3.9, -9, 26.1, 6.9), [(0, 2, 'dark_pave'), (2, 3, 'gold'), (3, 6, 'sand_pave')])
    for a, b in ((12.95, 13.75), (16.25, 17.05)):      # waves along the carpet
        m = on(a, 1.6, b, 6.9); G.waves(m, 'ivory_pave', 'sea', per=1.7, high=.16, band=.20, along='z'); G.paint(on(a, 1.6, a + .05, 6.9) | on(b - .05, 1.6, b, 6.9), 'gold')
    drive = on(X0 - 1, 6.9, X1 + 1, 11.0); G.herringbone(drive, 'brick', 'brick2'); e = np.minimum(Z - 6.9, 11.0 - Z); G.paint(drive & (e < .30), 'dark_pave'); G.paint(drive & (e < .35) & (e > .30), 'gold')
    for x in np.arange(-5.4, 38, 5.1): m = drive & (np.abs(X - x) < .30) & (e > .35); G.paint(m, 'sand_pave'); G.paint(m & (np.abs(X - x) > .25), 'dark_pave'); s = np.abs(np.mod(Z - 6.9, .8) - .4) + np.abs(X - x); G.paint(m & (s < .22), 'coral')
    G.lozenges(on(12.9, 7.25, 17.1, 10.65), 15, 7.25, 68, ((38, 'sand_pave'), (34, 'dark_pave'), (32, 'ivory_pave')), .60)
    verge = on(-BIG, 11.0, BIG, 12.0); G.slabs(verge, 'ivory_pave', 17, 'sand_pave', None, (0, 4)); G.paint(on(-BIG, 11.0, BIG, 11.1), 'dark_pave')
    # ── the road, sunk; the crossing lies level with the pavements
    road = on(-BIG, 12, BIG, 14) | on(-BIG, 16, BIG, 18); G.paint(road, 'asphalt'); G.Y[road] = 4
    n = masonry.noise(X * .42, Z * 0 + 2.2, Z * 1.1, 91) + .35 * masonry.noise(X * 1.7, Z * 0, Z * 2.6, 92); G.paint(road & (n > .32), 'puddle')
    for x, z, a, b in ((2.8, 17.1, 2.6, .55), (9.4, 16.9, 2.2, .45), (11.6, 12.9, 1.2, .5), (18.9, 16.8, 1.6, .55), (22.0, 17.2, 2.7, .5), (21.4, 13.1, 2.4, .45), (6.0, 13.2, 2.3, .4), (26.6, 16.9, 1.7, .5)): G.paint(road & (np.hypot((X - x) / a, (Z - z) / b) + .35 * masonry.noise(X * 1.3, Z * 0 + 5.1, Z * 2.4, 93) < 1), 'puddle')      # where neon lies in the wet
    for a, b, c, d in ((-6.5, 12.55, -3.1, 13.5), (3.4, 16.5, 6.0, 17.5), (6.9, 12.62, 8.4, 13.4), (20.4, 16.12, 24.2, 16.9), (25.4, 12.9, 27.5, 13.9), (33, 16.4, 37.2, 17.4)): G.paint(on(a, b, c, d), 'tar')
    for z in (13.0, 17.0): G.paint((np.abs(Z - z) < .06) & (np.mod(X + .4, 4.6) < 1.8), 'line')
    for z in (13.8, 16.2): G.paint((np.abs(np.abs(Z - z) - .075) < .03), 'yellow')
    for z in (12.25, 17.75): G.paint(np.abs(Z - z) < .05, 'line')
    for x in (3.0, 10.2, 20.6, 27.4):
        for z in (12.12, 17.88): m = on(x - .4, z - .13, x + .4, z + .13); G.paint(m, 'iron'); G.paint(m & (np.mod(G.i, 2) == 0) & (np.abs(Z - z) < .08), 'onyx')
    for x, z in ((8.9, 13.2), (22.7, 16.9), (3.8, 17.2)): r = np.hypot(X - x, Z - z); G.paint(r < .42, 'iron'); G.paint((r < .30) & ((G.i + G.j) % 2 == 0), 'tar')
    brick = on(13, 12, 17, 18); G.herringbone(brick, 'brick', 'brick2'); G.Y[brick] = 0
    for z0, z1 in ((12.3, 13.7), (16.3, 17.7)): G.paint(on(13, z0, 17, z1) & (np.mod(X - 13.05, .65) < .40), 'line')
    G.paint(on(13, 12, 13.1, 18) | on(16.9, 12, 17, 18), 'kerbstone')
    for s, x in ((-1, 13.0), (1, 17.0)):
        for k in range(1, 5): a, b = sorted((x + s * .25 * (k - 1), x + s * .25 * k)); m = road & (X > a) & (X < b); G.Y[m] = k - 1 if k < 4 else 3; G.paint(m, 'asphalt'); G.paint(m & (np.abs(np.mod(Z, 1.0) - .5) < .22 - .05 * k), 'line')
    # ── the median
    med = (on(-BIG, 14, 13, 16) | on(17, 14, BIG, 16)); G.waves(med, 'ivory_pave', 'coral', per=1.6, high=.14, band=.22); G.paint(med & (np.abs(Z - 15) > .62), 'sand_pave')
    G.paint(on(13.1, 14, 16.9, 16), 'sand_pave'); G.lozenges(on(13.1, 14, 16.9, 16), 15, 14, 40, ((22, 'dark_pave'), (20, 'ivory_pave'), (12, 'sea'), (10, 'white_stone'), (5, 'gold')), .9)
    # ── kerbs
    for z, s in ((12, -1), (14, 1), (16, -1), (18, 1)): m = ((Z - z) * s > 0) & ((Z - z) * s < .15); G.paint(m & ~((X > 13) & (X < 17) & ((z == 14) | (z == 16))), 'kerbstone')
    G.paint(on(4.2, 18, 11.4, 18.15), 'redkerb')
    for z in (11.35, 18.2): m = on(13, z, 17, z + .45); G.paint(m, 'yellow'); G.paint(m & (np.mod(G.i, 3) == 0) & (np.mod(G.j, 3) == 0), 'line')      # studs before the road
    # ── the pavement on this side
    south = on(-BIG, 18.15, BIG, BIG) & ~on(13, 18.15, 17, 18.65); G.slabs(south, 'ivory_pave', 20, 'sand_pave', 'dark_pave', (0, 4)); G.paint(south & (Z < 18.45), 'sand_pave')
    sea = south & (Z > 18.95) & (Z < 20.75) & ~((X > 12.75) & (X < 17.25)); G.waves(sea, 'white_stone', 'sea', per=2.4, high=.17, band=.30)
    for z in (18.90, 20.75): G.paint(south & (np.abs(Z - z - .05) < .10), 'dark_pave'); G.paint(south & (np.abs(Z - z - .05) < .03), 'gold')
    for z in (25.45, 28.75): G.paint(south & (np.abs(Z - z) < .125), 'dark_pave'); G.paint(south & (np.abs(Z - z) < .03), 'gold')
    for x in (-1, 3, 7, 11, 19, 23, 27, 31): m = south & (Z > 20.9) & (np.abs(X - x) < .10); G.paint(m, 'sand_pave'); [G.paint(m & (np.abs(Z - z) + np.abs(X - x) < .16), 'coral') for z in np.arange(21.9, 35, 1.0)]
    q = (12.9, 18.65, 17.1, 28.6); run = on(*q); G.paint(run, 'sand_pave'); G.lozenges(run, 15, 25.05, 28, ((30, 'ivory_pave'), (17, 'dark_pave'), (15, 'coral'), (11, 'gold'), (10, 'white_stone'), (6, 'sea'), (2.5, 'gold')))
    e = G.edge(q, [(0, 1, 'gold'), (1, 8, 'onyx'), (8, 9, 'gold')]); side = np.minimum(X - q[0], q[2] - X) < np.minimum(Z - q[1], q[3] - Z); G.key(run & (e >= 1) & (e < 8), np.where(side, G.j, G.i), (e - 1).astype(int), 'onyx', 'gold')
    G.paint((np.hypot(X - 15, Z - 22) < 3.05), 'dark_pave')
    bus = on(5.7, 18.45, 9.5, 20.3); G.herringbone(bus, 'sand_pave', 'ivory_pave'); G.edge((5.7, 18.45, 9.5, 20.3), [(0, 2, 'dark_pave')])
    G.paint(on(17.8, 23.0, 22.3, 26.0) & (np.hypot(X - 20, Z - 24.5) < 1.55), 'gold'); G.herringbone(np.hypot(X - 20, Z - 24.5) < 1.5, 'coral', 'brick'); r = np.hypot(X - 20, Z - 24.5); G.paint((r < 1.2) & (r > 1.1), 'gold'); G.paint(r < .3, 'gold')
    with H.group('floor', mirror=1, cut=0, light=4):
        G.lay(T); tufts(G, T); G.fine(15, 22, rose(3.0), T, ['gold', 'onyx', 'sea', 'ivory_pave', 'coral', 'white_stone', 'dark_pave', 'sand_pave'])
        for x, z in ((6.2, 21.9), (7.4, 21.9), (8.6, 21.9), (21.2, 21.15), (22.4, 21.15), (23.6, 21.15)): G.fine(x, z, star(), T, ['gold', 'coral'])
        for z in (12, 18):      # letters of steel in the kerb are left to the sharp things
            pass


def joint(H, T):
    """the row between the kerb and its studs, which nobody had paved: grass turned to stone cell by cell, so that every face, and with it the light on it, stays as it is"""
    with H.group('floor'):
        stone = H.look([0xcfc1a2, 0xc4b594, 0xd8ccb2], rough=.47, vary=.05).ids(); b = H.grid[H.c(13, 0):H.c(17, 0), :, H.c(18.15, 2):H.c(18.2, 2)]
        for n in ('lawn', 'lawn2', 'lawn3'):
            for k, i in enumerate(getattr(T, n).ids()): b[b == i] = stone[k % 3]


# ── the hotel ──
def hotel(R, H, T):
    for a, b in ((4.1, 9.3), (20.7, 25.9)): wing(H, T, a, b, -1.6, 4.6)
    for x in (4.1 + 1.3, 4.1 + 3.9, 20.7 + 1.3, 20.7 + 3.9): pane(R, x - .85, 1.05, x + .85, 3.2, -1.71); R.lamp('area', 'lamp_windows', at=(x, 2.3, -1.5), to=(0, -.35, 1), power=2.2, size=(1.5, 2.2), color=HOT)
    # the glazed front under the canopy
    a, b = 9.3, 20.7; H.box(a, 0, -3.2, b, 5.15, -1.6, T.stone); H.box(a + .3, 0, -3.15, b - .3, 3.8, -1.9, None); H.box(a + .3, -.05, -3.15, b - .3, 0, -1.6, T.onyx); w = H.wall(a, 0, -1.6, 0)
    for i in range(5):
        u = 1.15 + 2.275 * i; wide = 1.7 if i != 2 else 1.95; opening(H, T, w, u - wide / 2, u + wide / 2, 3.35, wide=6)
        for p in doorleaves(H, T, w, u, wide, 3.35, leaves=2, transom=.8)[0]: pane(R, a + p[0], p[1], a + p[2], p[3], -1.72)
    for i in range(6): pilaster(H, T, a + max(.30, min(11.10, .0125 + 2.275 * i)), -1.6, 0, w=.45, d=.15, y1=4.15, scale=.52)
    # behind the glass a glimpse of the lobby: columns before a wall of honey stone over a foot of sea green, gold along foot and cornice, a lustre over every pair of doors
    H.box(a + .3, 0, -3.2, b - .3, 3.8, -2.85, T.pale_stone1); H.box(a + .3, -.05, -2.85, b - .3, 0, -1.6, T.ivory_pave); g = H.wall(a, 0, -2.85, 0); g.cells(q_(.3), 146, 0, q_(11.1), 152, 1, T.gold1); g.cells(q_(.3), 0, 0, q_(11.1), 10, 1, T.onyx1)
    g.cells(q_(.3), 10, 0, q_(11.1), 38, 1, T.sea1); g.cells(q_(.3), 38, 0, q_(11.1), 98, 1, T.stone1); g.cells(q_(.3), 98, 0, q_(11.1), 146, 1, T.sea1); g.cells(q_(.3), 96, 0, q_(11.1), 98, 2, T.gold1); g.cells(q_(.3), 38, 0, q_(11.1), 40, 2, T.gold1); g.cells(q_(.3), 24, 0, q_(11.1), 26, 2, T.gold1)
    for k in range(-1, 15):      # an even colonnade that runs on behind doors and piers, so that no bar of a door cuts anything in half
        c = q_(1.15 + 2.275 * (k + .5) / 3)
        if c < q_(.3) + 7 or c > q_(11.1) - 7: continue
        g.cells(c - 5, 10, 0, c + 5, 16, 5, T.gold1); g.cells(c - 4, 16, 0, c + 4, 134, 3, T.pale_stone1); [g.cells(c + f, 18, 3, c + f + 1, 132, 4, T.pale_stone1) for f in (-3, -1, 1, 3) if f < 4]; g.cells(c - 5, 134, 0, c + 5, 138, 5, T.gold1); g.cells(c - 6, 138, 0, c + 6, 146, 5, T.pale_stone1)
    for i in range(5):
        u = 1.15 + 2.275 * i; c = q_(u); g.cells(c - 1, 124, 6, c + 1, 146, 8, T.gold1)
        for v, half, deep in ((122, 9, 6), (114, 6, 4), (107, 3, 2)): g.cells(c - half, v, 7 - deep, c + half, v + 2, 7 + deep, T.gold1); [g.cells(c + f, v - 4, 6 + deep - 1, c + f + 2, v, 6 + deep + 1, T.room_lit1) for f in range(-half, half, 3) if f + 2 <= half]; g.cells(c - half + 1, v - 3, 8 - deep, c + half - 1, v, 6 + deep, T.n_warm1)
        R.lamp('area', 'lamp_windows', at=(a + u, 3.72, -2.25), power=16, size=(1.6, .5), color=(1, .82, .56)); R.lamp('area', 'lamp_windows', at=(a + u, .15, -2.0), to=(0, .45, -1), power=5, size=(1.6, .1), color=(1, .74, .42))
    for x in (10.6, 12.8, 15, 17.2, 19.4): R.lamp('area', 'lamp_windows', at=(x, 2.0, -1.55), to=(0, -.25, 1), power=3.4, size=(1.6, 3.0), color=HOT)
    lamps = canopy(R, H, T, 9.3, 20.7, -1.6, 4.4, 4.25, 5.15, [(10.05, 3.4), (19.95, 3.4)], 'MANDALAY BAY')
    for x, y, z in lamps: R.lamp('spot', 'lamp_streets', at=(x, y - .06, z), power=9, angle=112, blend=.8, radius=.08, color=HOT)
    words(R, 'MANDALAY BAY', 15, 4.47, 4.44, size=.42, depth=.06, res=3, mat='glow_letters'); R.lamp('area', 'lamp_signs', at=(15, 4.7, 5.2), to=(0, -.55, .3), power=14, size=(10.6, .3), color=(1, .74, .40)); R.lamp('area', 'lamp_signs', at=(15, 5.0, 5.1), to=(0, .1, -1), power=3, size=(9, .3), color=HOT)
    # the carpet: small cubes, a pile high
    P = orn.carpet(q_(2.4), q_(8.8)); tones = [T.H.look([c], rough=.97, vary=.12, grain=1) for c in (0x9c1f2c, 0x4a0f1c, 0xd9a44e, 0xf0e2c4, 0x1d5f66, 0xb23440, 0xe08a4a)]
    with H.group('rug', cut=0, mirror=0): H.stamp(np.array([t.ids()[0] for t in tones], np.uint16)[P][:, None, :], H.c(13.8, 0), H.c(0, 1), H.c(1.75, 2))


def spouts(x, z):
    """where water leaves the stone: over the rims of both bowls, and in arcs from the ends of the pool towards the middle"""
    ring = lambda n, r, y, rise, run: [[x + r * math.sin(a), y, z + r * math.cos(a), rise, run, math.degrees(a)] for a in (2 * math.pi * k / n for k in range(n))]
    return ring(18, 1.0, 1.04, .5, .42) + ring(10, .50, 1.59, .45, .30) + [[x + s * 2.3, -.1, z + dz, 4.1, 1.25, -s * 90 + s * dz * 14] for s in (-1, 1) for dz in (-1.1, -.55, 0, .55, 1.1)] + [[x, 1.92, z, 2.6, .12, a] for a in range(0, 360, 60)]


def garden(R, H, T):
    # letters that are cream by day and burn at night
    R.extra['materials'] = {'glow_letters': {'color': [1, .88, .62], 'emit': [2.6, 2.1, 1.4], 'metal': 0, 'rough': .35}, 'lit_red': {'color': [.44, .006, .010], 'emit': [1.0, .010, .016], 'metal': 0, 'rough': .35}, 'lit_blue': {'color': [.012, .05, .30], 'emit': [.02, .07, .42], 'metal': 0, 'rough': .35}}
    R.extra['furnish'] = {'most': [4e4, 7e4], 'clear': .5, 'slim': 1.0}; R.webp = 87
    R.extra['spouts'] = [[round(v, 3) for v in s] for x in (8.5, 21.5) for s in spouts(x, 5.5)]
    for x in (8.5, 21.5): basin(H, T, (x - 2.8, 3.7, x + 2.8, 7.2)); bowls(H, T, x, 5.5); bed(H, T, (x - 3.5, 2.05, x + 3.5, 3.10), .5)
    for x in (12.2, 17.8): block(H, T, (x - .65, 4.7, x + .65, 6.8), [(0, .10, .05, T.base_stone), (.10, .40, 0, T.pale_stone), (.35, .375, .025, T.gold1), (.40, .50, .05, T.pale_stone1)]); [w.panel(4, 5, q_(L) - 4, 13, [(1, 1, T.pale_stone1), (None, 0, T.sea1)]) for w, L in H.faces((x - .65, 4.7, x + .65, 6.8)).values()]
    for x in (12.5, 17.5): turned(H, x, 0, 3.5, [(0, .10, .40, T.base_stone1), (.10, .15, .35, T.gold1), (.15, .30, (.30, .16), T.pale_stone1), (.30, .35, .22, T.gold1), (.35, .65, (.18, .42), T.pale_stone1), (.65, .75, .44, T.pale_stone1), (.75, .775, .47, T.gold1), (.775, .825, .45, T.pale_stone1), (.725, .825, .36, None), (.70, .75, .36, T.soil1)])
    for a, b in ((1.2, 9.2), (20.8, 28.8)): gardenwall(H, T, a, b, 1.3)
    for q in ((2.3, 14.2, 6.5, 15.0), (7.3, 14.2, 12.5, 15.0), (18.9, 14.2, 24.3, 15.0)): bed(H, T, q, .35)
    for q in ((8.9, 26.45, 13.1, 27.55), (17.72, 26.45, 23.28, 27.55)): bed(H, T, q, .40)
    # low walls close the plan in the east; the lawns have a kerb
    block(H, T, (28.4, 18.7, 28.7, 27.6), [(0, .15, .05, T.base_stone), (.15, .55, 0, T.stone), (.55, .575, .025, T.gold1), (.575, .65, .05, T.pale_stone1)])
    for x0, x1 in ((X0, 3.9), (26.1, X1)): H.box(x0, 0, 6.75, x1, .10, 6.9, T.kerbstone)


# ── signs and neon ──
SHOE = [(-1.05, -.80), (-.98, -.93), (-.45, -1.0), (-.25, -.92), (.42, -.12), (.60, -1.0), (.76, -1.0), (.92, .10), (.98, .62), (.80, .70), (.62, .34), (.30, .02), (-.02, -.16), (-.30, -.34), (-.52, -.50), (-.80, -.62)]
ARROW = [(-1, 1.1), (.35, 1.1), (.35, 0), (.8, 0), (.05, -1), (-.7, 0), (-.25, 0), (-.25, .55), (-1, .55)]


def inner(P, k): c = np.mean(P, 0); return [tuple(c + (np.array(p) - c) * k) for p in P]


def signs(R, H, T):
    neon = lambda name, dear=1: H.group('neon_' + name, lamp='lamp_signs', light=0, cut=1, gives=1, dear=dear)      # goes with its sign
    # Welcome: a lozenge on two posts, bulbs all round it, a star on top
    x, z, y = 21.6, 14.6, 3.05; pts = [(-1.75, 0), (-1.5, .52), (0, .86), (1.5, .52), (1.75, 0), (1.5, -.52), (0, -.86), (-1.5, -.52)]
    U = [(i - 3) * .425 for i in range(7)]; up = lambda u: 3.93 - .27 * abs(u)      # seven discs, one letter on each
    with H.group('welcome', cut=1, gives=1, dear=1.7):
        for s in (-1, 1): H.box(x + s * .95 - .05, 0, z - .05, x + s * .95 + .05, 4.0, z + .05, T.steel1); H.box(x + s * .95 - .15, .35, z - .15, x + s * .95 + .15, .45, z + .15, T.gold1)
        plate(H, pts, x, y, z - .15, z + .15, T.red1, .10); plate(H, pts, x, y, z - .175, z + .175, T.cream_paint1); plate(H, pts, x, y, z + .125, z + .175, T.gold1, .025); plate(H, pts, x, y, z + .125, z + .15, T.cream_paint1, -.025)
        S = [(math.sin(math.pi * k / 8) * (.46 if k % 2 == 0 else .15), math.cos(math.pi * k / 8) * (.46 if k % 2 == 0 else .15)) for k in range(16)]; plate(H, S, x, 4.35, z - .075, z + .075, T.gold1)
        for u in U: H.shape_(x + u - .25, up(u) - .25, z - .15, x + u + .25, up(u) + .25, z + .20, T.white1, lambda X, Y, Z, c=x + u, h=up(u): np.hypot(X - c, Y - h) < .21)
    with neon('welcome', 1.7): plate(H, pts, x, y, z + .15, z + .175, T.n_face1, -.05); dots(H, pts_grown(pts, .05), x, y, z + .15, z + .225, [T.n_amber1, T.n_white1], .115); tube(H, S, x, 4.35, z + .075, z + .10, T.n_red1, 1.6, True); [H.shape_(x + u - .25, up(u) - .25, z + .20, x + u + .25, up(u) + .25, z + .225, L, f) for u in U for L, f in ((T.n_disc1, lambda X, Y, Z, c=x + u, h=up(u): np.hypot(X - c, Y - h) < .185), (T.n_ring1, lambda X, Y, Z, c=x + u, h=up(u): np.abs(np.hypot(X - c, Y - h) - .1975) < .0135))]
    for c, u in zip('WELCOME', U): words(R, c, x + u, up(u) - .115, z + .252, size=.24, depth=.012, mat='lit_red', font='figb', cut=0, gives='welcome', side=False)
    for t, size, yy, c, font in (('to Fabulous', .24, 3.12, 0x16357c, 'yell'), ('LAS VEGAS', .44, 2.58, None, 'figb'), ('Nevada', .22, 2.27, 0x16357c, 'yell')): words(R, t, x, yy + .03, z + .182, size=size, depth=.03, mat='lit_blue' if c else 'lit_red', font=font, cut=0, gives='welcome', side=False)
    # the arrow of a motel
    x, z = 3.2, 19.4; block(H, T, (x - .85, z - .45, x + .85, z + .45), [(0, .05, .05, T.base_stone), (.05, .20, 0, T.gravel)])
    with H.group('arrow', cut=1, gives=1, dear=.66):
        for s in (-1, 1): H.box(x + s * .35 - .05, .2, z - .25, x + s * .35 + .05, 2.6, z - .15, T.bronze1)
        plate(H, ARROW, x, 1.75, z - .15, z + .10, T.navy1, .05); plate(H, ARROW, x, 1.75, z - .15, z + .125, T.orange1); plate(H, [(-.96, .60), (.31, .60), (.31, 1.06), (-.96, 1.06)], x, 1.75, z + .10, z + .15, T.navy1)
    with neon('arrow', .66): tube(H, pts_grown(ARROW, -.03), x, 1.75, z + .125, z + .15, T.n_cyan1, 1.6, True); dots(H, [(.05, .45), (.05, -.72)], x, 1.75, z + .125, z + .20, [T.n_amber1], .17, False, 3); dots(H, [(-.42, -.15), (.05, -.80), (.52, -.15)], x, 1.75, z + .125, z + .20, [T.n_amber1], .19, False, 3)
    words(R, 'MOTEL', x - .33, 1.75 + .72, z + .152, size=.24, depth=.03, font='figb', c=0xffc060, cut=0, gives='arrow')
    # the shoe
    x, z = 25.9, 14.7; block(H, T, (x - .85, z - .35, x + .85, z + .35), [(0, .05, .05, T.base_stone), (.05, .20, 0, T.gravel)])
    with H.group('shoe', cut=1, gives=1):
        for s in (-1, 1): H.box(x + s * .35 - .05, .2, z - .25, x + s * .35 + .05, 1.9, z - .15, T.bronze1)
        plate(H, SHOE, x, 1.65, z - .15, z + .10, T.pink1); plate(H, SHOE, x, 1.65, z - .15, z + .05, T.navy1, .05)
    with neon('shoe'): tube(H, pts_grown(SHOE, -.045), x, 1.65, z + .10, z + .15, T.n_pink1, 1.8, True); dots(H, [(-.72, -.80), (-.38, -.78), (.02, -.36), (.42, .06), (.74, .36)], x, 1.65, z + .10, z + .15, [T.n_white1], .13, False)
    # the tall screen by the drive
    x, z = .5, 7.6; W, G = T.pale_stone1, T.gold1; q = (x - 1.7, z - .3, x + 1.7, z + .3); f = H.wall(x - 1.7, 0, z + .3, 0)
    with H.group('pylon', cut=1, gives=1, dear=.7):
        block(H, T, q, [(0, .10, .10, T.base_stone), (.10, .90, .05, T.base_stone), (.90, .95, .10, W), (.95, .975, .075, G), (.975, 5.6, 0, T.stone), (4.70, 4.725, .025, G), (5.5, 5.55, .05, W), (5.55, 5.6, .10, W), (5.6, 5.625, .125, G), (5.625, 5.70, .15, W)]); H.box(x - 1.3, 1.25, z + .15, x + 1.3, 4.55, z + .35, T.onyx1); f.frame(q_(.4) - 3, 50 - 3, q_(3.0) + 3, 182 + 3, 3, 3, G); f.frame(q_(.4) - 6, 50 - 6, q_(3.0) + 6, 182 + 6, 3, 2, W)
        for u in (.2, 3.2): f.panel(q_(u) - 5, 48, q_(u) + 5, 184, [(1, 1, W), (None, 0, T.sea1)]); f.stamp(medallion(T, 5), q_(u) - 5, 14, 2)
        f.cells(q_(.25), 190, -1, q_(3.15), 219, 0, T.sea1, 'full'); H.box(x - .5, 5.7, z - .1, x + .5, 5.85, z + .1, W); H.box(x - .25, 5.85, z - .1, x + .25, 6.0, z + .1, W); H.box(x - .10, 6.0, z - .1, x + .10, 6.1, z + .1, G)
    with neon('pylon', .7): f.cells(q_(.25), 189, 1, q_(3.15), 190, 2, T.n_cyan1); f.cells(q_(.25), 219, 1, q_(3.15), 220, 2, T.n_cyan1); [f.cells(u, v, 3, u + 2, v + 2, 4, T.n_amber1 if (v // 6) % 2 else T.n_white1) for v in range(48, 184, 6) for u in (q_(.4) - 6, q_(3.0) + 4)]
    words(R, 'Mandalay Bay', x, 4.98, z + .305, size=.30, depth=.012, side=False, res=3, mat='glow_letters', cut=0, gives='pylon'); y0, y1 = 1.28, 4.52; R.add('p_screen', quad((x - 1.27, y0, z + .355), (x + 1.27, y0, z + .355), (x + 1.27, y1, z + .355), (x - 1.27, y1, z + .355), uv=((0, 0), (1, 0), (1, -1), (0, -1))), dens=0, live='screen:boulevard', cut=0, gives='pylon')


def pts_grown(P, d):
    """a closed line of points moved outwards by d"""
    P = np.array(P, float); a = 0.5 * sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(P, np.roll(P, -1, 0))); s = 1 if a > 0 else -1; out = []
    for p, q, r in zip(np.roll(P, 1, 0), P, np.roll(P, -1, 0)): u, v = (q - p) / np.linalg.norm(q - p), (r - q) / np.linalg.norm(r - q); n1, n2 = np.array([u[1], -u[0]]) * s, np.array([v[1], -v[0]]) * s; b = n1 + n2; out.append(tuple(q + d * b / max(.35, (1 + n1 @ n2))))
    return out


# ── the pavement on this side ──
def pavement(R, H, T):
    # the shelter: its back to the road, open to the pavement; two living posters, one towards the walk and one towards the road
    x0, x1, z0, z1 = 5.9, 9.3, 18.80, 20.0; S, G = T.navy1, T.gold1
    with H.group('shelter', cut=1, gives=1):
        for x in (x0, x1 - .1): H.box(x, 0, z1 - .1, x + .1, 2.4, z1, S); H.box(x - .05, 0, z1 - .15, x + .15, .10, z1 + .05, G)
        H.box(x0 - .15, 2.4, z0 - .15, x1 + .15, 2.45, z1 + .25, G); H.box(x0 - .15, 2.45, z0 - .15, x1 + .15, 2.55, z1 + .25, T.teal_roof); H.box(x0, 2.55, z0, x1, 2.65, z1 + .10, T.teal_roof)
        H.box(x0 - .15, 2.45, z1 + .20, x1 + .15, 2.70, z1 + .25, T.sea1); H.box(x0 - .15, 2.70, z1 + .20, x1 + .15, 2.725, z1 + .275, G)      # a board for the name
    with H.group('stopback', cut=1, gives=1):      # its back stays when the roof makes way for a guest who waits under it
        for x in (x0, 7.95, x1 - .1): H.box(x, 0, z0, x + .1, 2.4, z0 + .1, S); H.box(x - .05, 0, z0 - .05, x + .15, .10, z0 + .15, G)
        for a, c in ((x0 + .1, 7.95), (8.05, x1 - .1)): H.box(a, .30, z0 + .025, c, .35, z0 + .075, S); H.box(a, 2.25, z0 + .025, c, 2.40, z0 + .075, S)
        H.box(8.10, .30, z0, 9.15, 2.25, z0 + .10, S)
    with H.group('stopbench', cut=0):
        for k in range(4): H.box(6.2, .45, 19.10 + k * .10, 7.85, .475, 19.175 + k * .10, T.wood1)
        for x in (6.35, 7.6): H.box(x, 0, 19.15, x + .1, .45, 19.45, S)
    pane(R, x0 + .1, .35, 7.95, 2.25, z0 + .05, gives='stopback')
    for z, u, n in ((z0 + .105, 1, 'stop_sea'), (z0 - .005, -1, 'stop_gold')): a, c = (8.14, 9.11)[::u]; R.add('p_screen', quad((a, .36, z), (c, .36, z), (c, 2.19, z), (a, 2.19, z), uv=((0, 0), (1, 0), (1, -1), (0, -1))), dens=0, live='screen:' + n, cut=0, gives='stopback')
    words(R, 'The Deuce', (x0 + x1) / 2, 2.495, z1 + .252, size=.165, depth=.012, mat='glow_letters', cut=0, gives='shelter', side=False)
    # gates: to the valet, and to the pyramid
    with H.group('gate_valet', cut=1, gives=1, dear=.7): f, b, v, t = portal(H, T, 1.9, 22.5, 90, 2.7, 2.75, .5); f.cells(-q_(1.5), v + 5, -1, q_(1.5), t - 8, 0, T.sea1, 'full'); f.panel(-q_(1.5), v + 4, q_(1.5), t - 7, [(1, 1, T.gold1)])
    words(R, 'Valet', 2.155, 3.02, 22.5, 90, .34, .012, side=False, mat='glow_letters', cut=0, gives='gate_valet')
    with H.group('gate_luxor', cut=1, gives=1, hide=NEAR, dear=.66):
        f, b, v, t = portal(H, T, 15.5, 27.9, 0, 3.4, 3.0, .5, .5, 'onyx', 'gold1', .75)
        for w in (f, b):
            w.cells(-q_(1.9), v + 5, -1, q_(1.9), t - 7, 0, T.navy1, 'full'); r = q_(.22); c = v + (t - v) // 2 - 1
            for s in (-1, 1):
                for k, (l, th) in enumerate(((44, 2), (38, 2), (30, 2), (20, 2))): u0, u1 = sorted((s * (r + 14), s * (r + 14 + l))); w.cells(u0, c + 5 - k * 3, 0, u1, c + 5 - k * 3 + th, 1, T.gold1 if k % 2 == 0 else T.sea1)
        with H.group('neon_luxor', lamp='lamp_signs', light=0, cut=1, gives=1, hide=NEAR, dear=.66): f.cells(-q_(1.7), v - 1, 1, q_(1.7), v, 2, T.n_cyan1); b.cells(-q_(1.7), v - 1, 1, q_(1.7), v, 2, T.n_cyan1)
    words(R, 'Luxor', 15.5, 3.22, 28.16, 0, .26, .012, side=False, mat='glow_letters', cut=0, gives='gate_luxor', hide=NEAR); words(R, 'Luxor', 15.5, 3.22, 27.64, 180, .26, .012, side=False, mat='glow_letters', cut=0, gives='gate_luxor', hide=NEAR)
    # a box for somebody who does not move
    q = (4.45, 24.05, 5.35, 24.95); block(H, T, q, [(0, .05, .05, T.gold), (.05, .35, 0, T.gold1), (.35, .40, .05, T.gold1)]); [w.panel(3, 3, q_(L) - 3, 13, [(1, 1, T.brass1), (None, 0, T.red1)]) for w, L in H.faces(q).values()]; words(R, 'NOT A STATUE', 4.9, .155, 24.955, size=.085, depth=.012, mat='enamel', c=0xffe0a0, font='figb')
    mascot(R, H, T, 10.7, 18.95)


def mascot(R, H, T, x, z):
    """a slot machine with legs that waves at the traffic"""
    G, W = T.gold1, T.white1; b = lambda a, y0, c, d, y1, e, k: H.box(x + a, y0, z + c, x + d, y1, z + e, k)
    with H.group('mascot', cut=1, gives=1):
        for s in (-1, 1): c = x + s * .175; H.box(c - .10, 0, z - .15, c + .10, .125, z + .20, W); H.box(c - .10, .025, z - .125, c + .10, .05, z + .225, T.red1); H.box(c - .075, .125, z - .10, c + .075, .5, z + .05, T.navy1)
        b(-.5, .5, -.25, .5, 1.55, .25, T.red1); b(-.55, .5, -.3, .55, .575, .3, G); b(-.55, 1.05, -.275, .55, 1.10, .3, G); H.shape_(x - .5, 1.55, z - .25, x + .5, 2.05, z + .25, T.red1, lambda X, Y, Z: np.hypot(X - x, Y - 1.55) < .5); H.shape_(x - .55, 1.55, z + .15, x + .55, 2.1, z + .275, G, lambda X, Y, Z: np.abs(np.hypot(X - x, Y - 1.55) - .5) < .035)
        b(-.425, 1.125, .225, .425, 1.525, .275, G); b(-.4, 1.15, .225, .4, 1.5, .30, T.cream_paint1); [b(u - .0125, 1.15, .275, u + .0125, 1.5, .325, G) for u in (-.1375, .1375)]
        eye = lambda u: (b(u - .075, 1.65, .25, u + .075, 1.85, .275, W), b(u - .025, 1.70, .275, u + .05, 1.80, .30, T.navy1)); eye(-.15); eye(.15); b(-.15, 1.575, .25, .15, 1.60, .275, G); b(-.3, .65, .25, .3, .70, .325, T.onyx1); b(-.25, .8, .25, .25, .9, .275, T.sea1)
        H.box(x + .5, 1.15, z - .05, x + .65, 1.25, z + .05, W); H.box(x + .575, 1.15, z - .05, x + .675, 1.65, z + .05, W); H.box(x + .55, 1.65, z - .075, x + .75, 1.85, z + .075, W); H.box(x + .525, 1.70, z - .025, x + .55, 1.8, z + .05, W); H.box(x - .65, 1.15, z - .05, x - .5, 1.25, z + .05, W); H.box(x - .70, .85, z - .05, x - .60, 1.25, z + .05, W); H.box(x - .725, .70, z - .075, x - .575, .85, z + .075, W)
    with H.group('neon_mascot', lamp='lamp_signs', light=0, cut=1, gives=1): f = H.wall(x, 1.55, z + .275, 0); [f.cells(i - 1, j - 1, 0, i + 1, j + 1, 1, T.n_amber1) for i, j in ((round(20 * math.cos(t)), round(20 * math.sin(t))) for t in np.linspace(.1, math.pi - .1, 11))]
    for u in (-.27, 0, .27): words(R, '7', x + u, 1.22, z + .302, size=.20, depth=.015, mat='enamel', c=0xc01c28, font='figb', cut=0, gives='mascot')


def far(R):
    """the ground beyond the cubes, in the same colours, out to the town"""
    g = lambda m, q, y, c, d=2: [R.add(m, floor(a, b, c_, e, y).tint(c), dens=d, atlas=1, mirror=0) for a, b, c_, e in q]
    side = lambda z0, z1: [(FAR[0], z0, X0, z1), (X1, z0, FAR[1], z1)]
    for z0, z1 in ((12, 14), (16, 18)): g('asphalt', side(z0, z1), -D, (.62, .66, .78))
    g('kerb', side(14, 16) + side(18, 18.3) + side(11.7, 12), 0, (1, .95, .85)); g('paving', side(6.9, 11.0), 0, (1.0, .52, .34)); g('paving', side(11.0, 11.7) + side(18.3, 40), 0, (1.0, .94, .80)); g('gravel', side(-30, 6.9), 0, (.42, .66, .30)); g('gravel', [(X0, -30, X1, Z0)], 0, (.42, .66, .30)); g('paving', [(X0, Z1, X1, 60)], 0, (1.0, .94, .80))
    for z0, z1 in ((13.76, 13.82), (16.18, 16.24)): g('stucco', side(z0, z1), -D + .004, lin(0xf0b429), 0)
    R.add('stucco', join([floor(x, z - .06, x + 1.8, z + .06, -D + .004) for z in (13, 17) for a, b in ((FAR[0], X0 - 2), (X1, FAR[1] - 2)) for x in np.arange(a, b, 4.6)]).tint((.9, .88, .82)), dens=0, mirror=0)
    R.add('kerb', join([quad((a, -D, z), (b, -D, z), (b, 0, z), (a, 0, z)) for z in (12, 16) for a, b in ((FAR[0], X0), (X1, FAR[1]))]), dens=0, mirror=0)


def lights(R):
    R.thing('street_lamp_twin', lamp='lamp_streets', cut=1)
    for x, z in LAMPS + BEYOND: R.put('street_lamp_twin', x, z, 0, 1.0); R.lamp('point', 'lamp_streets', at=(x, 4.35, z), power=20, radius=.18, color=LAMP)
    TEAL, SUN = (.06, .85, .80), (1, .80, .50)      # warm light up the trunks, as before the real house; sea green twice, each from a box one can see
    for x, z, c in ((5, 2.9, SUN), (8.5, 2.9, SUN), (20.6, 2.9, SUN), (25, 2.9, SUN), (1.5, 10.6, TEAL), (28.5, 10.6, SUN), (28.0, 20.2, TEAL), (1.7, 25.6, SUN), (28.0, 26.6, SUN), (4.4, 14.6, SUN), (32, 15, SUN), (-4, 15, SUN), (31.5, 9.4, SUN), (-1.5, 9.2, SUN)): R.lamp('spot', 'lamp_floods', at=(x, .60, z + .30), to=(0, 1, -.10), power=20 if c is SUN else 26, angle=54, blend=.9, radius=.08, color=c)
    for x in (12.2, 17.8): R.lamp('spot', 'lamp_floods', at=(x, .15, 7.4), to=(0, .55, -.8), power=5, angle=64, blend=.9, radius=.06, color=HOT)
    for x in (4.4, 6.7, 9.0, 21.0, 23.3, 25.6): R.lamp('spot', 'lamp_floods', at=(x, .10, -.75), to=(0, 1, -.30), power=9, angle=110, blend=1, radius=.06, color=(1, .74, .42))
    for x in (3.0, 5.2, 7.4, 22.6, 24.8, 27.0): R.lamp('spot', 'lamp_floods', at=(x, .1, 2.0), to=(0, 1, -.5), power=2.2, angle=110, blend=1, radius=.05, color=(1, .74, .42))
    for x in (8.5, 21.5):
        for s in (-1, 1): R.lamp('area', 'lamp_floods', at=(x + s * 1.6, -.05, 5.5), to=(0, 1, .02), power=5, size=(1.6, 2.4), color=(.16, .82, 1))
        R.lamp('area', 'lamp_floods', at=(x, 1.08, 5.5), to=(0, 1, 0), power=.9, size=(1.2, 1.2), color=(.3, .9, 1))
    S = lambda x, y, z, to, p, size, c: R.lamp('area', 'lamp_signs', at=(x, y, z), to=to, power=p, size=size, color=c)
    S(25.9, 1.5, 15.05, (0, -.45, 1), 9, (1.6, 1.6), PINK); S(25.9, 1.5, 14.3, (0, -.5, -1), 4, (1.6, 1.6), PINK); S(3.2, 1.8, 19.75, (0, -.45, 1), 6, (1.4, 1.8), AMBER); S(3.2, 1.8, 19.7, (.3, -.6, .6), 5, (1.4, 1.8), CYAN); S(21.6, 3.0, 15.0, (0, -.42, 1), 12, (3.2, 1.4), (1, .78, .42)); S(21.6, 3.0, 15.1, (0, 0, -1), 1.2, (3.2, 1.4), (1, .85, .62)); S(21.6, 3.0, 14.3, (0, -.5, -1), 4, (3, 1), (1, .4, .2))
    S(.5, 2.9, 8.1, (.15, -.35, 1), 14, (2.4, 3.2), (.55, .62, 1)); S(.5, 5.1, 8.2, (0, -.1, -1), 1.4, (2.8, .2), HOT); S(15.5, 2.9, 27.5, (0, -.6, -1), 4, (3.2, .1), CYAN); S(15.5, 2.9, 28.3, (0, -.6, 1), 4, (3.2, .1), CYAN); S(2.4, 3.0, 22.5, (1, -.6, 0), 5, (.2, 2.4), HOT); S(10.7, 1.6, 19.4, (0, -.3, 1), 1.6, (.8, .6), AMBER)
    R.lamp('area', 'lamp_streets', at=(8.62, 1.27, 18.95), to=(0, -.2, 1), power=4, size=(.95, 1.8), color=(.45, .85, 1)); R.lamp('area', 'lamp_streets', at=(8.62, 1.27, 18.76), to=(0, -.2, -1), power=4, size=(.95, 1.8), color=(1, .55, .45)); R.lamp('area', 'lamp_streets', at=(7.6, 2.36, 19.45), power=4, size=(2.8, .3), color=(1, .95, .88))
    # the houses to the south, over the guest's shoulder: gold in the middle, amber and blue beside it
    S(15, 6.5, 33, (0, -.62, -1), 55, (8, 2), (1, .74, .40)); S(3, 6, 31, (.25, -.7, -1), 42, (5, 2), (1, .66, .42)); S(27, 6, 31, (-.25, -.7, -1), 55, (5, 2), (.30, .55, 1))
    # what the boulevard throws back from both sides: other houses' neon, pink from the north, blue from the south
    S(-7, 5.5, 13, (1, -.45, .1), 45, (6, 3), (1, .36, .50)); S(37, 5.5, 17, (-1, -.45, -.1), 60, (6, 3), (.18, .5, 1))


def plants(R):
    """everything from the library of things: palms, beds, cars, furniture of the street"""
    g = np.random.default_rng(12); num = lambda a, b, n: g.uniform(a, b, n)
    def put(name, *spots, model=None, lo=False, **k):
        R.thing(name, model, lo, **k)
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, float(x), float(z), float(r), float(s), y)
    put('palm_date_m', (1.5, 10.6, 70), (28.5, 10.6, 200)); put('palm_date_far', (5, 2.6, 20, .9, .4), (25, 2.6, 140, .92, .4), (30.6, 4.6, 80, 1.05), (-2.6, 5.2, 10, 1.1), (34.5, 7.0, 100, 1), (-8, 7.0, 30, .95), model='palm_date_m', lo=True); put('palm_fan_m', (28.0, 20.2, 50, .8), (28.0, 26.6, 200, .72), (1.7, 25.6, 90, .74)); put('palm_fan_far', (8.5, 2.6, 0, .92, .4), (21.5, 2.6, 90, .9, .4), (-1.5, 9.2, 30), (31.5, 9.4, 200), (.6, 3.4, 60), model='palm_fan_m', lo=True); put('palm_date_s', (4.4, 14.6, 0, .72, .25)); put('palm_date_low', (1.2, 5.6, 60), (28.9, 6.4, 120), model='palm_date_s', lo=True)
    put('palm_fan_l', *[(x, 15, 47 * i, .9 + .1 * (i % 3), .0) for i, x in enumerate((-4, 32, 40, -12, 50, -21, 60, -30))], *[(x, 9.6, 31 * i, .84, 0) for i, x in enumerate((38, -9, 47, -17, 56, -26))], *[(x, 20.4, 57 * i, .8, 0) for i, x in enumerate((33, 41, -9, -17, 50))], lo=True, mirror=0)
    put('cypress', (2.2, .5, 0, .95), (3.3, .4, 50, 1.05), (26.7, .4, 90, 1.02), (27.8, .5, 130, .94), (8.6, -.4, 200, .9), (21.4, -.4, 260, .92), mirror=0)
    row = lambda x0, x1, z, step, y, s=1.0, r=0: [(x, z, (r + 180 * (i % 2)), s, y) for i, x in enumerate(np.arange(x0 + step / 2, x1, step))]
    put('hedge', *row(1.4, 9.1, .75, 1.95, 0), *row(20.9, 28.6, .75, 1.95, 0), *[(29.3, z, 90, 1, 0) for z in np.arange(19.6, 28, 1.95)], *[(29.6, z, 90, 1, 0) for z in (8.6, 10.4)], *row(-3.5, .3, 26.0, 1.95, 0), *row(4.6, 13.4, 30.4, 1.95, 0), *row(17.6, 27.4, 30.4, 1.95, 0), mirror=0)
    put('hedge_far', *row(-46, -4.5, 6.3, 1.95, 0), *row(30.5, 72, 6.3, 1.95, 0), *row(-46, -6.5, 21.6, 1.95, 0), *row(36.5, 72, 21.6, 1.95, 0), *[(x, z, r, 1.7) for x, z, r, _, _ in row(-60, 2, -4.0, 3.2, 0) + row(28, 90, -4.0, 3.2, 0)], model='hedge', lo=True, fine=1, mirror=0)
    put('flowerbed_petunia', *row(7.5, 12.3, 14.6, .95, .25, .62), *row(18.2, 24.8, 2.6, .98, .40, .8), *[(x, 14.6, 90 * i, .55, .25) for i, x in enumerate((2.8, 3.5, 5.3, 6.0))], mirror=0); put('flowerbed_marigold', *row(19.1, 24.1, 14.6, .95, .25, .62), *row(17.95, 23.05, 27.0, 1.02, .30, .76), mirror=0); put('flowerbed_red', *row(5.2, 11.8, 2.6, .98, .40, .8), *row(9.1, 12.9, 27.0, .97, .30, .74), mirror=0)
    put('agave', *[(x, z, r, s) for x, z, r, s in zip(num(-7, -1.6, 4), num(3.4, 6.2, 4), num(0, 360, 4), num(.7, 1.1, 4))], *[(x, z, r, s) for x, z, r, s in zip(num(31.5, 38, 4), num(2.5, 6, 4), num(0, 360, 4), num(.7, 1.1, 4))], (12.5, 3.5, 30, .62, .72), (17.5, 3.5, 100, .62, .72), lo=True, mirror=0)
    put('shrub_round', *[(x, z, r, s) for x, z, r, s in zip(np.r_[num(-14, -5, 5), num(33, 48, 6)], num(-3, 5.6, 11), num(0, 360, 11), num(.9, 1.6, 11))], lo=True, mirror=0); put('bougainvillea', (.4, 5.9, 0, .9), (29.7, 3.0, 90, 1), (9.7, .9, 0, .8), (20.3, .9, 90, .8), (-3, 23.6, 0, 1), (-3.4, 21.4, 50, 1.1), spare=('p_bark',), mirror=0)
    put('stone_elephant', (12.2, 5.75, 10, .74, .5), (17.8, 5.75, -10, .74, .5), crisp=1); put('flagpole', (9.2, 7.05, 0, 1, .25), (20.8, 7.05, 0, 1, .25), mirror=0); put('bench', (11.6, 20.5, 90), (18.4, 20.5, -90), mirror=0); put('bin', (12.45, 18.84), (17.55, 18.84), (3.68, 20.32), mirror=0); put('signpost_valet', (5.0, 21.0), mirror=0); put('signpost_taxi', (7.0, 24.0), mirror=0); put('signpost_north', (23.0, 26.0), mirror=0); put('hydrant', (1.7, 18.95, 0), mirror=0); put('news_rack', (22.75, 18.72, 0), mirror=0); put('bollard', *[(x, 11.7) for x in (12.8, 17.2)], *[(x, 18.35) for x in (12.8, 17.2)], *[(x, 28.9) for x in (14.4, 16.6)], mirror=0)
    put('hotdog_cart', (24.75, 21.75), crisp=1); put('cafe_table', (23.6, 23.6), (25.6, 24.6, 30), mirror=0); put('cafe_stool', (22.9, 23.6), (24.3, 23.6), (24.9, 24.6), (26.3, 24.6), mirror=0); put('busker_case', (20.4, 25.1, 10), mirror=0); put('amp_stack', (19.35, 23.95, 20), mirror=0); put('mic_stand', (20.1, 24.75, 0), mirror=0); put('traffic_signal', (10.6, 14.6, -90, 1, .25), (19.25, 14.6, 90, 1, .25)); put('rope_140', (8.8, 22.9), (10.2, 22.9), mirror=0); put('stanchion', (8.1, 22.9), (9.5, 22.9), (10.9, 22.9), mirror=0)
    seats = ('p_leather', 'p_plastic'); put('car_limo', (8.0, 9.5, 90), spare=seats); put('car_taxi', (23.8, 9.5, -90, .92), spare=seats); put('car_taxi_near', (6, 26.65, 90, .92), model='car_taxi', spare=seats, hide='x>1&x<10.9', shadeless=1)      # seen only past the lens, never on the way to the guest
