"""The cabana row in cubes: seven cabanas of striped canvas round four hot tubs on decks of teak, a bar under thatch, lotus canals down the middle with an old banyan full of lanterns, a pond with three fires, strings of paper lanterns
from pole to pole, rows of loungers, palms and flower beds inside the garden wall; the town behind it. The plan is the walk's (docs/rpg/js/world3d/rooms/pool.js). The water, the lotus and the koi are the game's."""
import math
import numpy as np
from shapes import at, letters
import masonry
from masonry import CELL
from cubes_shore import *
from cubes_club import *

WALKS = [(2, 2, 28, 5), (12, 5, 18, 27), (2, 13, 28, 18), (-4, 14, 2, 17), (12, 27, 18, 28)]; DECKS = [(5, 5, 12, 12), (18, 5, 25, 12), (5, 18, 12, 25), (18, 18, 25, 25)]; TUBS = [(8.5, 8.5), (21.5, 8.5), (8.5, 21.5), (21.5, 21.5)]
CABANAS = [('cab_1', 4.2, 3.6, 0, 'stripe_blue'), ('cab_2', 8.4, 3.6, 0, 'stripe_red'), ('cab_3', 21.6, 3.6, 0, 'stripe_red'), ('cab_4', 25.8, 3.6, 0, 'stripe_blue'), ('cab_5', 3.9, 21.5, 90, 'stripe_red'), ('cab_6', 26.1, 21.5, -90, 'stripe_blue'), ('cab_7', 26.1, 15.5, -90, 'stripe_red')]
BEDS = [(2.7, 11.6, 4.1, 12.6), (2.2, 17.9, 4.2, 18.7), (25.5, 17.95, 27.5, 18.85), (2.3, 25.5, 4.3, 27.1), (25.7, 25.5, 27.7, 27.1), (10.9, 26.05, 12.3, 27.15), (17.7, 26.05, 19.1, 27.15)]
WARM, HOT, MOON = (1, .80, .56), (1, .72, .44), (.80, .90, 1); PAPER = [(1, .55, .22), (1, .33, .28), (1, .72, .26), (.98, .30, .52), (.36, .86, .80)]


def words(R, t, x, y, z, r=0, size=.2, depth=.018, mat='bronze', font='marc', **k): R.add(mat, at(at(letters(t, size, depth, font, res=2), 0, 0, .004), x, y, z, r), dens=0, **k)


def build(R):
    R.world = dict(place='lazy_river', bearing=10, gain=1.0, low=dict(day_gold=(250, 14, .75), day_dawn=(132, 12, .40))); R.look = 'day_morning'; R.webp = 80; R.extra['sunFrom'] = [.75, 1.0]; R.cubes = True; R.volume = (0, 0, 30, 30, 2.0, [.4, 1.4, 3.2, 6.0]); R.cell = 70
    R.coarse = dict(twice={k: (4, None) for k in ('rocks_w', 'rocks_e', 'crests', 'crests_w', 'crests_e')})      # phones
    R.layers = {'day_noon': dict(spp=24, less=2), 'day_night': dict(spp=24, less=2, gain=1.5), 'day_morning': dict(spp=14), 'day_gold': dict(spp=24, less=2, gain=(2.7, 2.25, 1.75)), 'day_dusk': dict(spp=24, less=2, gain=1.5), 'day_dawn': dict(spp=14, gain=(2.4, 2.15, 1.9)), **{'lamp_' + k: dict(spp=32, less=2, gain=g) for k, g in (('windows', 1.3), ('streets', 1.3), ('floods', 2.4))}}
    R.probes = [((15, 2.4, 13), (-40, 0, -14), (70, 40, 60)), ((15, 2.4, 23), (-40, 0, -14), (70, 40, 60))]; R.camera = {'open': True}; R.signed = ['mandalay_beach']; R.keep = ['birdFlock', 'cabCanal:live:0.045', 'poolGary:live:0.025', 'hotTub:live', 'cabMister:live', 'fireFountain:live:0', 'tikiTorch:live:0']
    R.extra['materials'] = {'cream_letters': {'color': [1, .91, .72], 'emit': [.50, .42, .27], 'metal': 0, 'rough': .4}}; R.extra['ground'] = dict(middle=[15, 14], half=[17.4, 17], y=-.03); R.extra['grade'] = {'contrast': 1.12, 'bloom': .1}; R.extra['furnish'] = {'most': [3.5e4, 1.4e5], 'clear': .5}
    R.views = dict(game=((15.5, 3.2, 24.5), (15, 1.4, 13), 50), wide=((15, 5.2, 30.5), (15, 1.2, 12), 58), cab=((8.8, 1.9, 7.6), (8.2, 1.2, 3.4), 52), bar=((15.6, 2.0, 8.6), (15, 1.5, 3.4), 52), tub=((8.5, 3.2, 14.2), (8.5, .4, 8), 55), banyan=((17.8, 2.4, 16.8), (14.6, 2.6, 9.5), 58), pond=((13.2, 2.0, 18.2), (15.4, .7, 14), 50), west=((9.8, 2.2, 16.4), (1, 1.4, 15.4), 58), east=((19.5, 2.4, 16.8), (27, 1.2, 15.5), 55), massage=((22.8, 1.8, 14.6), (25.8, .6, 12.2), 45), south=((15.5, 2.6, 19), (15.5, .8, 30), 60), top=((15, 34, 15), (15, 0, 14.9), 58), night=((9, 2.6, 17.8), (17, 1.6, 9), 60))
    H = R.hall = masonry.Hall((-2.4, -.6, -3.0), (32.4, 7.6, 31.0)); H.seeds = [(15.5, 5, 18)]; H.fields[''] = dict(common=[-.17, .17]); T = club(H, shore(H)); ways(H, T); paving(H, T)
    ground(H, T); edges(R, H, T); waters(R, H, T); huts_(R, H, T); hung(R, H, T); furnish(R); lamps(R)


def ground(H, T):
    P = Plan(H); X, Z = P.X, P.Z; P.put(np.ones(X.shape, bool), T.lawn, 0); beach = P.rect(2, .9, 28, 28); P.put(beach, T.sand); n = soft(X, Z, 2.4, 3); walk = P.inner(*WALKS) > 0; deck = P.inner(*DECKS) > 0
    P.put(beach & (n > .75), y=CELL); P.put(beach & (soft(X, Z, .55, 9, 2) > 1.35), y=-CELL)
    steps = [wander((3, 12.9), (4.6, 5.4), 11, .3), wander((4.2, 24.6), (3.2, 18.8), 12, .3), wander((26, 24.8), (26.8, 18.9), 13, .3), wander((26.8, 13), (26, 5.4), 14, .4), wander((5.2, 27), (11, 25.3), 15, .3), wander((25, 27), (19, 25.3), 16, .3)]; P.put(trails(P, steps, 5) & beach & ~walk & ~deck, T.trod, -CELL)
    d = P.inner(*WALKS); P.put(walk, T.tile_b, 0); joint = lambda v, s: np.mod(np.floor(v / E + 1e-6), s) == 0; P.put(walk & (np.mod(np.floor(X / E / 40 + 1e-6) + np.floor(Z / E / 40 + 1e-6), 2) == 1), T.tile_a); P.put(walk & (joint(X, 40) | joint(Z, 40)), T.tile_joint); drift = walk & beach & ~deck & (d < .02 + .32 * np.clip(soft(X, Z, 1.5, 21) + .05, 0, 1)); P.put(drift, T.sand, 0)
    for i, q in enumerate(DECKS): P.put(P.rect(*q), T.planks_x if i in (0, 3) else T.planks_z, 0); P.put(P.rect(*q) & (P.inner(q) < .15), T.teak_dark, 0)
    mosaic_way(P, T, (2, 15.7, 28, 17.7))
    for _, x, z, r, _ in CABANAS: w, e = (1.85, 1.4) if r == 0 else (1.4, 1.85); P.put(P.rect(x - w, z - e, x + w, z + e), T.planks_z if r == 0 else T.planks_x, 0)
    P.put(P.rect(12.5, 2, 17.5, 5.0), T.planks_z, 0)
    for q in ((.9, 0, 2, 14), (.9, 17, 2, 28), (28, 0, 29.1, 28), (2, 28.2, 28, 29), (.9, .9, 29.1, 2)): P.put(P.rect(*q), T.soil, .25)
    for q in BEDS: P.put(P.rect(*q), T.lime, .30); P.put(P.inner(q) > .15, T.soil, .25)
    P.pour()


def edges(R, H, T):
    for a, b in (((.7, .7), (14.9, .7)), ((15.1, .7), (29.3, .7))):
        with H.group('wall_n', back=0): garden_wall(H, T, a, b, h=1.45)
    for x, bits in ((.7, ((.5, 13.6), (17.4, 28.8))), (29.3, ((.5, 14.6), (14.6, 28.8)))):
        for a, b in bits:
            with H.group(f'wall_{x:.0f}_{a:.0f}', cut=0): garden_wall(H, T, (x, a), (x, b), h=1.30)
    with H.group('wall_s', cut=0): H.box(.5, 0, 29.0, 29.5, .35, 29.3, T.grey); H.box(.5, .35, 28.95, 29.5, .40, 29.35, T.coping); H.box(2, 0, 28, 28, .3, 28.2, T.grey); H.box(2, .3, 27.95, 28, .35, 28.2, T.coping)
    for x, z0, z1 in ((1.9, .9, 13.6), (1.9, 17.4, 28), (28, .9, 28)): H.box(x, 0, z0, x + .1, .35, z1, T.coping)
    H.box(2, 0, 1.9, 28, .35, 2.0, T.coping)
    with H.group('crests', back=0): [crest(H, T, x, .7, 1.45) for x in (6.3, 11.6, 18.6, 23.7)]
    with H.group('crests_w'): [crest(H, T, .7, z, 1.30, 90) for z in (9, 22)]
    with H.group('crests_e'): [crest(H, T, 29.3, z, 1.30, 90) for z in (9, 21)]
    with H.group('gate', cut=1, gives=1): gate(H, T, 1.6, 15.5, 3.2, 2.3, 90)
    words(R, 'Mandalay Beach', 1.79, 2.40, 15.5, 90, .22, .02, cut=0, gives='gate')
    with H.group('rocks_w', cut=1, back=0): R.bowls = heap(H, T, 5.4, -1.0, 7.0, 2.2, 3, 3)
    with H.group('rocks_e', cut=1, back=0): R.bowls += heap(H, T, 24.6, -1.0, 6.4, 2.0, 8, 2)


def waters(R, H, T):
    for x, z in TUBS: tub(R, H, T, x, z)
    canal(H, T, 15, 8, 12); canal(H, T, 15, 19, 24); R.fires = firepond(R, H, T, 15, 14.4)


def huts_(R, H, T):
    for i, (n, x, z, r, c) in enumerate(CABANAS): cabana(R, H, T, n, x, z, r, c, seed=i)
    tikibar(R, H, T, 15, 3.7, 4.0); words(R, 'Shade Tax', 15, 2.63, 3.7 + 1.802, size=.33, depth=.02, mat='cream_letters', cut=0, gives='bar_hut')


def hung(R, H, T):
    """paper lanterns: on four lines between poles and in the banyan"""
    R.hung = []; tree = banyan(R, H, T, 15, 9.9)
    for k, (x, z, w) in enumerate(((8.5, 12.3, 7.4), (22.4, 12.0, 6.8), (8.5, 18.1, 7.4), (22.4, 18.0, 6.8))):
        for i, p in enumerate(poles(H, T, x, z, w, 4.6, f'poles_{k}')): R.hung.append((*p, (i * 2 + k) % 5, (i + k) % 3 == 1, 1.0 + .2 * ((i + k) % 2), f'poles_{k}'))
    for i, (x, y, z, _) in enumerate(tree): R.hung.append((x, y + .20, z, (i * 3) % 5, i % 2, 1.1, 'banyan'))


def furnish(R):
    def put(name, *spots, cut=None, **k):
        R.thing(name, **k, **({} if cut is None else {'cut': cut}))
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)
    for k, c in enumerate(PAPER):
        for tall in (0, 1): q = [(x, z, 40 * i, s, y) for i, (x, y, z, n, t, s, _) in enumerate(R.hung) if n == k and bool(t) == bool(tall)]; q and put(f'paper_{k}{tall}', *q, model=('lantern_globe', 'lantern_tall')[tall], tint=c, lamp='lamp_streets', cut=1, near=3.6)
    put('banyan_crown', (15, 9.9), cut=1); put('fire_bowl', *[(x, z, 40 * i, s * .85, y) for i, (x, y, z, s) in enumerate(R.fires)], cut=0); put('club_stool', *[(x, 5.35) for x in (13, 14, 15, 16, 17)], cut=0, tint=(.15, .60, .62)); put('mist_post', (4.4, 12.6), (18.9, 13.2, 50), (18.6, 17.7, 20), (11.2, 17.9, 70)); put('massage_bed', (25.6, 12.5, 90), cut=0)
    put('board_tubs', (12.7, 12.1, 12)); put('board_happy', (6.6, 13.1, 10)); put('daybed_round', (3.6, 9.4, 45), (26.4, 9.4, -45), (15, 25.8), cut=0); put('towel_stack', (14.6, 26.0, 20, 1.2, .47), (15.35, 26.1, -15, 1.2, .47), cut=0)
    for x0, up in ((7.5, (1, 1, 0, 1)), (21.5, (0, 1, 1, 1))): [put('lounger' if u else 'lounger_flat', (x0 + (i - 1.5) * 1.1, 26, 0), cut=0) for i, u in enumerate(up)]
    put('towel_flat', (6.95, 26.2, 0, .62, .36), (22.05, 26.2, 0, .62, .36), cut=0); put('parasol_closed', (5.3, 25.4), (23.7, 25.4, 50)); put('parasol_red', (9.7, 25.4), (19.3, 25.4, 20)); put('tiki_torch', (6.3, 5.0), (23.7, 5.0), lamp='lamp_streets'); put('beach_bag', (10.0, 27.0, 40), (18.6, 25.1, 200), cut=0)
    put('hurricane_trio', *[(x + s * 2.32, z - 2.32, 30 * s, 1, .425) for x, z in TUBS for s in (-1, 1)], cut=0, fine=1); put('towel_stack_tub', *[(x - 2.32, z + 2.32, 45, 1, .425) for x, z in TUBS], model='towel_stack', cut=0, fine=1); put('drinks_tray', *[(x + 2.32, z + 2.30, 20, 1, .425) for x, z in TUBS], cut=0, fine=1)
    # palms: slender ones in the beds and behind the walls
    palms(put, {'s': [(2.65, 12.3, 40), (12.4, 6.5, 90), (3.0, 26.2, 20, 0.97)], 'm': [(17.6, 6.5, 270), (27.0, 26.2, 120)]}, {'s': [(12.4, -2.0, 80), (1.45, 8.0, 10), (18.6, -1.6, 290), (28.5, 12.2, 60)], 'm': [(8.8, -2.0, 20), (21.6, -1.8, 140), (-1.6, 6, 40), (31.6, 8, 160), (28.6, 27.2, 80), (1.4, 24.0, 200)], 'l': [(2.0, -1.9, 0), (28.0, -1.7, 30), (-1.7, 20.5, 200), (15.2, -2.4, 100), (28.6, 18.6, 30)]})      # the second set stands behind the walls and is left out on phones
    
    put('hedge_high', *[(x, -.45 - .2 * (i % 2), 0, 1.6) for i, x in enumerate((9.6, 12.1, 14.6, 17.1, 19.6))], model='hedge', cut=0); put('hedge_side', *[(s, z, 90, 1.5) for s in (.0, 30.0) for z in (2.2, 5.6, 9.0, 12.0, 15.5, 19.4, 22.8, 26.0) if s or z != 15.5], model='hedge', cut=0, fine=1)
    g = np.random.default_rng(6); bed = {k: [] for k in ('shrub_round', 'bougainvillea', 'agave', 'grass_tuft', 'yucca', 'hedge_low', 'bed_leaf', 'bed_bloom')}; names = ['hedge_low', 'bougainvillea', 'shrub_round', 'hedge_low', 'grass_tuft', 'hedge_low', 'bougainvillea', 'hedge_low', 'yucca', 'hedge_low', 'bougainvillea', 'hedge_low']; i = 0
    for x, ends in ((1.42, ((1.6, 12.6), (18.6, 27.8))), (28.6, ((1.6, 27.8),))):
        for a, b in ends:
            for z in np.arange(a, b, 1.15): n = names[i % 12]; i += 1; bed[n].append((x + g.normal() * .05, z + g.normal() * .1, 90 if n == 'hedge_low' else g.uniform(0, 360), g.uniform(.75, .95) * (.8 if n == 'bougainvillea' else 1), .25))
    for j, x in enumerate(np.arange(2.6, 27.6, 1.05)): bed['hedge_low' if j % 3 else 'grass_tuft'].append((x, 28.6, 0, .9, .25))
    for j, x in enumerate(np.arange(2.5, 27.6, 1.0)): bed[('bougainvillea', 'hedge_low', 'bed_leaf')[j % 3]].append((x, 1.42, (40 * j, 0, 40 * j)[j % 3], (.62, .9, 1.0)[j % 3], .25))
    for q in BEDS:
        n = max(2, round((q[2] - q[0]) / .66)); c = (q[1] + q[3]) / 2
        for j in range(n): x = q[0] + (j + .5) * (q[2] - q[0]) / n; k = (j + int(q[0])) % 4; bed[('bed_bloom', 'grass_tuft', 'bougainvillea', 'agave')[k] if k < 3 or int(q[0]) % 2 else 'bed_bloom'].append((x, c + (.12 if j % 2 else -.12), 70 * j, (.95, .8, .62, .62)[k], .25))
    for j, (x, y, z, r) in enumerate(R.bowls): bed[('yucca', 'agave', 'bougainvillea')[j % 3]].append((x, z, 50 * j, r * 1.7, y - .02))
    for n, q in bed.items():      # every second plant stands only where graphics are fine: a phone draws a quarter
        k = 3 if n == 'bougainvillea' else 2; more_ = [v for i, v in enumerate(q) if i % k]
        for part, name, more in ((q[::k], n, {'fine': 1} if n in ('grass_tuft', 'yucca', 'agave', 'shrub_round') else {}), (more_, n + '_2', {'fine': 1})): part and put(name, *part, model=n, cut=0, **more)


def lamps(R):
    for x, y, z, n, t, s, _ in R.hung: c = np.array(PAPER[n]) * .55 + .45 * np.array((1, .74, .46)); R.lamp('point', 'lamp_streets', at=(x, y - .75 * s, z), power=4.0 if z != 9.9 else 6.0, radius=.14, color=tuple(c))
    for x, z in ((8.5, 12.3), (22.4, 12.0), (8.5, 18.1), (22.4, 18.0)): [R.lamp('spot', 'lamp_streets', at=(x + u, 3.4, z), to=(0, -1, 0), power=30, angle=54, blend=1, radius=.16, color=(1, .68, .38)) for u in (-2.6, 0, 2.6)]      # a pool under the lanterns, dimmer ground between
    for x, z in ((15, 6.6), (15, 24.5)): R.lamp('spot', 'lamp_streets', at=(x, 4.4, z), to=(0, -1, .1), power=20, angle=62, blend=.9, radius=.12, color=(1, .74, .46))
    for x, z in ((2.65, 12.3), (12.4, 6.5), (17.6, 6.5), (3.0, 26.2), (27, 26.2), (28.5, 12.2)): R.lamp('spot', 'lamp_floods', at=(x + .35, .40, z + .40), to=(-.03, 1, -.05), power=8, angle=46, blend=.9, radius=.05, color=HOT)
    for x, z in ((6.3, 5.0), (23.7, 5.0)): R.lamp('point', 'lamp_streets', at=(x, 1.95, z), power=5, radius=.08, color=(1, .56, .24))
    for z in (13.9, 17.1): R.lamp('point', 'lamp_streets', at=(1.95, 1.8, z), power=1.6, radius=.08, color=WARM)
    for i in range(3): R.lamp('spot', 'lamp_floods', at=(15.6 - .6 * i, .3, 8.6 + 1.2 * i), to=(-.15 + .15 * i, 1, .1 - .1 * i), power=7, angle=80, blend=.9, radius=.08, color=(1, .80, .50))
