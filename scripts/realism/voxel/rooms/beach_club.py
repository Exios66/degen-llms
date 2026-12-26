"""The day club in cubes: a pool of its own with a tall inflatable flamingo in it, a deck of pale stone with a sunburst for the dancers before the booth, a long bar under thatch, sofas in shells, loungers and round daybeds,
a fire with curved sofas, a swan of ice, a tower of blocks, bulbs on lines between white masts, two gates; the town behind the garden wall. The plan is the walk's (docs/rpg/js/world3d/rooms/pool.js). Water, floats, jets and the flamingo's drifting are the game's."""
import math
import numpy as np
from shapes import at, box, letters
from classic import lin
import masonry
from masonry import CELL
from cubes_shore import *
from cubes_club import *

DECK = (9, 6, 22, 24); POOL = (10, 8, 21, 16); BOARDS = [(18, 5, 27, 7), (22, 14, 28, 17)]; WALKS = [(13, -3, 18, 6), (28, 14, 34, 17)]; MASTS = [(12.1, 17.9), (18.9, 17.9), (12.1, 24.3), (18.9, 24.3)]
BEDS = [(2.2, 5.9, 3.8, 7.3), (2.15, 15.4, 3.65, 17.4), (26.35, 6.3, 27.85, 7.5), (26.35, 17.2, 27.85, 18.6), (2.7, 25.4, 6.1, 27.0), (25.6, 25.7, 27.6, 27.1)]
WARM, HOT, ROSE = (1, .80, .56), (1, .72, .44), (1, .42, .62)


def words(R, t, x, y, z, r=0, size=.2, depth=.018, mat='bronze', font='marc', **k): R.add(mat, at(at(letters(t, size, depth, font, res=2), 0, 0, .004), x, y, z, r), dens=0, **k)


def build(R):
    R.world = dict(place='lazy_river', bearing=350, gain=1.0, low=dict(day_gold=(236, 14, .75), day_dawn=(118, 12, .40))); R.look = 'day_morning'; R.webp = 80; R.extra['sunFrom'] = [.75, 1.0]; R.cubes = True; R.volume = (0, 0, 30, 30, 2.0, [.4, 1.4, 3.2, 6.0]); R.cell = 70; R.steps = .12
    R.coarse = dict(twice={k: (4, None) for k in ('rocks_w', 'rocks_e', 'crests', 'crests_w', 'crests_e')})      # phones
    R.layers = {'day_noon': dict(spp=24, less=2), 'day_night': dict(spp=24, less=2, gain=1.5), 'day_morning': dict(spp=14), 'day_gold': dict(spp=24, less=2, gain=(2.8, 2.2, 1.85)), 'day_dusk': dict(spp=24, less=2, gain=(1.6, 1.45, 1.5)), 'day_dawn': dict(spp=14, gain=(2.4, 2.1, 1.95)), **{'lamp_' + k: dict(spp=32, less=2, gain=g) for k, g in (('windows', 3.0), ('streets', 1.6), ('floods', 3.5), ('signs', 3.5))}}
    R.probes = [((15.5, 2.4, 11), (-40, 0, -14), (70, 40, 60)), ((15.5, 2.4, 21), (-40, 0, -14), (70, 40, 60))]; R.camera = {'open': True}; R.signed = ['mandalay_beach', 'rave_stage']; R.keep = ['birdFlock', 'firePitLounge:live:0', 'tikiTorch:live:0', 'clubFlamingo:live:0.05', 'clubJets:live', 'poolFloat:live:0.05', 'poolGary:live:0.025', 'beachFloor:live:0', 'clubCannon:live:0.05', 'poolBanner:live:0.1']
    R.extra['materials'] = {'cream_letters': {'color': [1, .91, .72], 'emit': [.50, .42, .27], 'metal': 0, 'rough': .4}, 'glow_letters': {'color': [1, .90, .74], 'emit': [1.7, 1.45, 1.1], 'metal': 0, 'rough': .35}}; R.extra['ground'] = dict(middle=[15, 14], half=[17.4, 17], y=-.03); R.extra['grade'] = {'contrast': 1.18, 'bloom': .07}; R.extra['furnish'] = {'most': [2.5e4, 9e4], 'clear': .5}
    R.views = dict(game=((15.5, 3.4, 26.5), (15.5, 1.5, 14), 52), wide=((15, 5.2, 30.5), (15, 1.2, 12), 58), pool=((16.5, 2.6, 18), (14.5, 1.2, 9), 60), bar=((22.6, 2.1, 8.8), (23, 1.5, 3.4), 55), shells=((8.4, 2.0, 7.8), (7, .9, 3.4), 55), floor=((15.6, 3.0, 26.6), (15.5, .8, 19), 55), fire=((10.2, 2.2, 23.2), (5.8, .5, 20), 52), swan=((20.6, 2.0, 22.4), (24.4, .9, 21), 55), west=((9.6, 2.2, 13), (2, .8, 11), 60), east=((21.8, 2.4, 14), (28, 1.4, 14.6), 58), south=((15.5, 2.6, 20), (15.5, .8, 30), 60), top=((15, 34, 15), (15, 0, 14.9), 58))
    H = R.hall = masonry.Hall((-1.6, -.6, -2.4), (31.6, 6.2, 30.4)); H.seeds = [(15.5, 5, 18)]; H.fields[''] = dict(common=[-.17, .17]); T = club(H, shore(H)); ways(H, T); paving(H, T)
    ground(H, T); edges(R, H, T); north(R, H, T); south(R, H, T); furnish(R); lamps(R)


def ground(H, T):
    P = Plan(H); X, Z = P.X, P.Z; P.put(np.ones(X.shape, bool), T.lawn, 0); beach = P.rect(2, .9, 28, 28); P.put(beach, T.sand); n = soft(X, Z, 2.4, 3); hard = (P.inner(*WALKS, DECK, *BOARDS) > 0) | P.rect(19.6, 2, 26.4, 5.2)
    P.put(beach & (n > .75), y=CELL); P.put(beach & (soft(X, Z, .55, 9, 2) > 1.35), y=-CELL)
    g = np.random.default_rng(12); spots = [(5.4, 8), (5.2, 14.8), (8.4, 7), (8.6, 17), (3.4, 18.4), (8.6, 22.6), (10.6, 25), (15.4, 25.2), (20.4, 25.2), (24.6, 26.4), (22.3, 22), (25.8, 21.8), (25.4, 18.4), (22.6, 17.8), (25.6, 7.6), (25.8, 13.6), (6, 5.4), (11.6, 5.2)]
    steps = [wander(a, spots[int(g.integers(len(spots)))], 50 + i, .6) for i, a in enumerate(spots)] + [wander((9.5, 25), (21, 25), 90 + i, .5) for i in range(3)]; P.put(trails(P, steps, 5) & beach & ~hard, T.trod, 0)
    walk = P.inner(*WALKS) > 0; joint = lambda v, s: np.mod(np.floor(v / E + 1e-6), s) == 0; P.put(walk, T.concrete, 0); P.put(walk & (joint(X, 40) | joint(Z, 40)), T.joint)
    checker(P, T, DECK); sunburst(P, T, 15.5, 20.7, 3.15)
    for q in BOARDS: P.put(P.rect(*q), T.planks_x, 0); P.put(P.rect(*q) & (P.inner(q) < .15), T.teak_dark, 0)
    P.put(P.rect(19.6, 2, 26.4, 5.0), T.planks_z, 0); mosaic_way(P, T, (22, 14.7, 28, 16.3))
    for q in ((.9, 0, 2, 28), (28, 0, 29.1, 14), (28, 17, 29.1, 28), (2, 28.2, 28, 29), (.9, .9, 13.2, 2), (17.8, .9, 29.1, 2)): P.put(P.rect(*q), T.soil, .25)
    for q in BEDS: P.put(P.rect(*q), T.lime, .30); P.put(P.inner(q) > .15, T.soil, .25)
    P.pour()


def edges(R, H, T):
    for a, b in (((.7, .7), (13.2, .7)), ((17.8, .7), (29.3, .7))):
        with H.group('wall_n', back=0, dear=.6): garden_wall(H, T, a, b, h=1.45)
    for x, bits in ((.7, ((.5, 14.6), (14.6, 28.8))), (29.3, ((.5, 13.4), (17.6, 28.8)))):
        for a, b in bits:
            with H.group(f'wall_{x:.0f}_{a:.0f}', cut=0, dear=.6): garden_wall(H, T, (x, a), (x, b), h=1.30)
    with H.group('wall_s', cut=0): H.box(.5, 0, 29.0, 29.5, .35, 29.3, T.grey); H.box(.5, .35, 28.95, 29.5, .40, 29.35, T.coping); H.box(2, 0, 28, 28, .3, 28.2, T.grey); H.box(2, .3, 27.95, 28, .35, 28.2, T.coping)
    for x, z0, z1 in ((1.9, .9, 28), (28, .9, 14), (28, 17, 28)): H.box(x, 0, z0, x + .1, .35, z1, T.coping)
    for x0, x1 in ((2, 13.2), (17.8, 28)): H.box(x0, 0, 1.9, x1, .35, 2.0, T.coping)
    with H.group('crests', back=0, dear=.6): [crest(H, T, x, .7, 1.45) for x in (5.6, 10.4, 20.2)]
    with H.group('crests_w', dear=.6): [crest(H, T, .7, z, 1.30, 90) for z in (8, 20)]
    with H.group('crests_e', dear=.6): [crest(H, T, 29.3, z, 1.30, 90) for z in (9, 22)]
    with H.group('gate_n', cut=1, gives=1): gate(H, T, 15.5, 2.3, 4.4, 2.3)
    words(R, 'MOOREA BEACH CLUB', 15.5, 2.39, 2.3 + .178, size=.235, depth=.02, cut=0, gives='gate_n')
    with H.group('gate_e', cut=1, gives=1): gate(H, T, 27.9, 15.5, 3.2, 2.3, -90)
    words(R, 'Moonlight Rave', 27.9 - .178, 2.40, 15.5, -90, .23, .02, cut=0, gives='gate_e')
    with H.group('rocks_w', cut=1, back=0, dear=.6): R.bowls = heap(H, T, 5.4, -1.0, 7.0, 2.2, 3, 3)
    with H.group('rocks_e', cut=1, back=0, dear=.6): R.bowls += heap(H, T, 24.8, -1.0, 6.4, 2.0, 8, 2)


def north(R, H, T):
    pool(H, T, POOL)
    for x in np.arange(6) * 1.7 + 15.5 - 4.25: H.box(x - .06, .05, 7.72, x + .06, .15, 7.84, T.brass1)
    for z in np.arange(4) * 1.7 + 12 - 2.55: [H.box(x - .06, .05, z - .06, x + .06, .15, z + .06, T.brass1) for x in (9.72, 21.28)]
    tikibar(R, H, T, 23, 3.7, 6.0); words(R, 'Tiki Tide', 23, 2.63, 3.7 + 1.802, size=.33, depth=.02, mat='cream_letters', cut=0, gives='bar_hut')
    for t in (11.2, 13.35, 15.5, 17.65, 19.8): R.lamp('point', 'lamp_floods', at=(t, .03, 9.2), power=2.6, radius=.14, color=(.40, .90, 1)); R.lamp('point', 'lamp_floods', at=(t, .03, 14.8), power=2.6, radius=.14, color=(.40, .90, 1))
    for z in (12,): [R.lamp('point', 'lamp_floods', at=(x, .03, z), power=2.6, radius=.14, color=(.40, .90, 1)) for x in (11, 20)]


def south(R, H, T):
    booth(R, H, T, 15.5, 18.4, 2.8, 'MOOREA', (236, 84, 140), (255, 190, 96)); words(R, 'MOOREA', 15.5, .53, 18.4 + .392, size=.46, depth=.02, mat='glow_letters', cut=0)
    words(R, 'MOOREA', 16.75, 4.20, 17.95, size=.56, depth=.04, mat='glow_letters', cut=0)      # hangs from the string of bulbs, over the heads of the dancers
    for u, top in ((15.75, 4.98), (17.75, 5.18)): R.add('enamel', box(u - .008, 4.74, 17.93, u + .008, top, 17.95).tint(lin(0x2a1c18)), dens=0, cut=0)
    H.box(13.35, 0, 19.35, 17.65, .025, 19.5, T.brass1); H.box(13.35, 0, 22.5, 17.65, .025, 22.65, T.brass1); [H.box(x - .075, 0, 19.35, x + .075, .025, 22.65, T.brass1) for x in (13.425, 17.575)]
    R.fire = firepit(R, H, T, 6, 20.4)
    for i, (x, z, h) in enumerate([(*q, 5.6) for q in MASTS] + [(12.0, 6.0, 3.6), (19.0, 6.0, 3.6)]):
        with H.group(f'mast_{i}', cut=1, gives=1): mast(H, T, x, z, h, T.bamboo1)      # each by itself, so that only the one before the lens gives way
    with H.group('masts', cut=1):
        for i in range(int(6.4 / .025)): t = (i + .5) * .025 / 6.4; H.box(18.8875, 5.52 - .35 * 4 * t * (1 - t) * .2, 17.9 + t * 6.4, 18.9125, 5.545 - .35 * 4 * t * (1 - t) * .2, 17.9 + t * 6.4 + .025, T.drape1, 'empty')
    with H.group('festoon', cut=1, light=0):
        L = [((12.1, 5.5, 17.9), (18.9, 5.5, 17.9), .55), ((12.1, 5.5, 24.3), (18.9, 5.5, 24.3), .7), ((12.1, 5.5, 17.9), (12.1, 5.5, 24.3), .6), ((12.1, 5.5, 17.9), (18.9, 5.5, 24.3), .8), ((12.0, 3.5, 6.0), (19.0, 3.5, 6.0), .4)]
        for a, b, s in L:
            for p in festoon(H, T, a, b, s, small=True): R.lamp('point', 'lamp_streets', at=p, power=6, radius=.12, color=HOT)


def furnish(R):
    def put(name, *spots, cut=None, **k):
        R.thing(name, **k, **({} if cut is None else {'cut': cut}))
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)
    turn = lambda x, z, r, u: (x + math.cos(math.radians(r)) * u, z - math.sin(math.radians(r)) * u)
    RED, CREAM, PINK = (.78, .10, .16), (.93, .85, .70), (.93, .45, .60)
    put('shell_red', (4, 4.1, 30, .92), (10.2, 3.9, -20, .92), model='shell_sofa', tint=RED, cut=0); put('shell_cream', (7.1, 3.6, 0, .92), model='shell_sofa', tint=CREAM, cut=0); put('shell_pink', (15.5, 26.4, 0, .92), model='shell_sofa', tint=PINK, cut=0)
    up, flat, towel = [], [], []
    for x, z, r, u, t in ((7.5, 11.5, 90, (1, 1, 0, 1, 1, 0), (1, 3)), (23.5, 10.7, -90, (1, 1, 0, 1, 1, 0), (1, 3))):
        for i in range(6): p = turn(x, z, r, (i - 2.5) * 1.1); (up if u[i] else flat).append((*p, r)); i in t and towel.append((*turn(*p, r - 90, .30), r, .62, .36))
    put('lounger', *up, cut=0); put('lounger_flat', *flat, cut=0); put('towel_flat', *towel, cut=0); put('towel_ace', (8.6, 25.6, 20, .9), model='towel_flat', tint=(1.0, .35, .40), cut=0); put('towel_sun', (25.6, 23.7, -20, .9), model='towel_flat', tint=(1.0, .72, .35), cut=0)
    put('parasol_red', (6.3, 8.5), (6.3, 14.5, 30), (24.9, 10.7, 15)); put('parasol_closed', (6.3, 11.5), (24.9, 8.0, 40), (24.9, 13.4, 80)); put('daybed_round', (4, 9.2, 80), (4, 13, 90), (26.5, 9, -80), (26.5, 12, -90), cut=0)
    put('stool_red', *[(x, 5.4) for x in (22, 24)], model='club_stool', tint=(.70, .10, .14), cut=0); put('stool_cream', *[(x, 5.4) for x in (21, 23, 25)], model='club_stool', tint=(.95, .88, .74), cut=0)
    put('club_speaker', (12.9, 18.3), (18.1, 18.3)); put('party_cannon', (11.3, 18.4, 38), (19.7, 18.4, -38), cut=0); put('mirror_pineapple', (18.9, 21, 0, .8, 4.40), spin=1); put('ice_swan', (24.2, 20), cut=0); put('block_tower', (23.6, 23.6), cut=0); put('board_tonight', (12.2, 3.1, 12))
    put('surf_rack', (22, 26.7)); put('cocktail_table', (12, 26), (18.9, 26.1)); put('drinks_tray', (12, 26, 20, .8, .80)); put('beach_ball', (10.5, 26.2), (20.8, 17.3, 60, 1.1)); put('tiki_torch', (9.3, 23.8), (21.7, 23.8), lamp='lamp_streets'); put('fire_bowl_pit', (R.fire[0], R.fire[2], 0, 1.05, .12), model='fire_bowl', cut=0); put('beach_bag', (8.15, 22.15, 200), cut=0)
    palms(put, {'s': [(3, 6.6, 30), (27.0, 26.4, 200)], 'm': [(2.9, 16.4, 120), (27.1, 17.9, 240)], 'l': [(3.4, 26.2, 80)]}, {'s': [(11.6, -2.0, 80), (28.6, 23.2, 10), (20.6, -1.6, 290), (1.4, 12, 60)], 'm': [(8.8, -2.0, 20), (22.4, -1.8, 140), (-1.6, 6, 40), (31.6, 9, 160), (1.4, 22.4, 80), (28.6, 5.2, 180)], 'l': [(2.0, -1.9, 0), (28.0, -1.7, 30), (-1.7, 20.5, 200), (31.4, 20, 100)]})      # the second set stands behind the walls and is left out on phones
    
    put('hedge_high', *[(x, -.45 - .2 * (i % 2), 0, 1.6) for i, x in enumerate((9.6, 12.1, 18.8, 21.2))], model='hedge', cut=0); put('hedge_side', *[(s, z, 90, 1.5) for s in (.0, 30.0) for z in (2.2, 5.6, 9.0, 12.0, 15.5, 19.4, 22.8, 26.0) if not s or z != 15.5], model='hedge', cut=0, fine=1)
    g = np.random.default_rng(6); bed = {k: [] for k in ('shrub_round', 'bougainvillea', 'agave', 'grass_tuft', 'yucca', 'hedge_low', 'bed_leaf', 'bed_bloom')}; names = ['bougainvillea', 'hedge_low', 'shrub_round', 'hedge_low', 'grass_tuft', 'bougainvillea', 'hedge_low', 'yucca', 'hedge_low', 'bougainvillea', 'hedge_low', 'hedge_low']; i = 0
    for x, ends in ((1.42, ((1.6, 27.8),)), (28.6, ((1.6, 13.0), (18.4, 27.8)))):
        for a, b in ends:
            for z in np.arange(a, b, 1.15): n = names[i % 12]; i += 1; bed[n].append((x + g.normal() * .05, z + g.normal() * .1, 90 if n == 'hedge_low' else g.uniform(0, 360), g.uniform(.75, .95) * (.8 if n == 'bougainvillea' else 1), .25))
    for j, x in enumerate(np.arange(2.6, 27.6, 1.05)): bed['hedge_low' if j % 3 else 'grass_tuft'].append((x, 28.6, 0, .9, .25))
    for j, x in enumerate([*np.arange(2.5, 12.8, 1.0), *np.arange(18.4, 27.6, 1.0)]): bed[('bougainvillea', 'hedge_low', 'bed_leaf')[j % 3]].append((x, 1.42, (40 * j, 0, 40 * j)[j % 3], (.62, .9, 1.0)[j % 3], .25))
    for q in BEDS:
        n = max(2, round((q[2] - q[0]) / .55)); c = (q[1] + q[3]) / 2; w = (q[3] - q[1]) * .22
        for j in range(n): x = q[0] + (j + .5) * (q[2] - q[0]) / n; k = (j + int(q[0])) % 4; bed[('bed_bloom', 'grass_tuft', 'bougainvillea', 'agave')[k] if k < 3 or int(q[0]) % 2 else 'bed_bloom'].append((x, c + (w if j % 2 else -w), 70 * j, (.95, .8, .62, .62)[k], .25))
    for j, (x, y, z, r) in enumerate(R.bowls): bed[('yucca', 'agave', 'bougainvillea')[j % 3]].append((x, z, 50 * j, r * 1.7, y - .02))
    for n, q in bed.items():      # every second plant stands only where graphics are fine: a phone draws a quarter
        k = 3 if n == 'bougainvillea' else 2; more_ = [v for i, v in enumerate(q) if i % k]
        for part, name, more in ((q[::k], n, {'fine': 1} if n in ('grass_tuft', 'yucca', 'agave', 'shrub_round') else {}), (more_, n + '_2', {'fine': 1})): part and put(name, *part, model=n, cut=0, **more)


def lamps(R):
    for x, z in ((3, 6.6), (2.9, 16.4), (27.1, 17.9), (27.0, 26.4), (3.4, 26.2), (28.6, 5.2)): R.lamp('spot', 'lamp_floods', at=(x + .35, .40, z + .40), to=(-.03, 1, -.05), power=8, angle=46, blend=.9, radius=.05, color=HOT)
    for x, z in ((9.3, 23.8), (21.7, 23.8)): R.lamp('point', 'lamp_streets', at=(x, 1.95, z), power=5, radius=.08, color=(1, .56, .24))
    for x in (13.3, 17.7): R.lamp('point', 'lamp_streets', at=(x, 1.8, 2.85), power=1.6, radius=.08, color=WARM)
    for z in (13.9, 17.1): R.lamp('point', 'lamp_streets', at=(27.35, 1.8, z), power=1.6, radius=.08, color=WARM)
    R.lamp('spot', 'lamp_floods', at=(13.9, .10, 14.6), to=(0, .95, -.55), power=46, angle=58, blend=.9, radius=.10, color=ROSE); R.lamp('spot', 'lamp_floods', at=(17.2, .10, 9.2), to=(-.65, .9, .35), power=30, angle=58, blend=.9, radius=.10, color=(1, .70, .48))
    R.lamp('spot', 'lamp_signs', at=(17.6, 3.2, 23.0), to=(1.3, 1.25, -2.0), power=16, angle=34, blend=.7, radius=.08, color=(1, .86, .62))
    for x, y, z, c in ((12.1, 5.3, 18.1, ROSE), (18.9, 5.3, 18.1, (1, .66, .34)), (12.1, 5.3, 24.1, (1, .66, .34)), (18.9, 5.3, 24.1, ROSE)): R.lamp('spot', 'lamp_signs', at=(x, y, z), to=((15.5 - x) * .22, -1, (21 - z) * .22), power=22, angle=74, blend=.9, radius=.10, color=c)
