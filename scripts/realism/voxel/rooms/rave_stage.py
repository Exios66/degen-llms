"""The festival stage on the sand in cubes: a rig of lattice towers under an arched roof, a wall of light that lives, a turning moon within lit arches, two wings with screens, columns of loudspeakers, rails before the pit,
bars with lines of light, cubes to dance on, two fires with sofas, coloured bulbs, palms. The plan is the walk's (docs/rpg/js/world3d/rooms/pool.js). Beams, moon, flames, puppets, balls and wands are the game's."""
import math
import numpy as np
from shapes import at, box, letters, quad
from classic import lin
import masonry
from masonry import CELL
from cubes_shore import *
from cubes_club import *

BOARDS = (3, 3, 27, 10); BEDS = [(3.2, 10.35, 4.9, 11.65), (25.2, 10.35, 26.9, 11.65), (3.2, 26.1, 4.9, 27.5), (25.3, 26.1, 27.1, 27.5), (9.7, 26.5, 11.5, 27.5), (19.5, 26.5, 21.3, 27.5)]
PINK, CYAN, VIOLET, WARM, HOT = (1, .30, .66), (.24, .82, 1), (.62, .38, 1), (1, .82, .60), (1, .72, .44)


def words(R, t, x, y, z, r=0, size=.2, depth=.018, mat='bronze', font='marc', **k): R.add(mat, at(at(letters(t, size, depth, font, res=2), 0, 0, .004), x, y, z, r), dens=0, **k)


def screen(R, name, x, y, z, w, h): R.add('p_screen', quad((x - w / 2, y, z), (x + w / 2, y, z), (x + w / 2, y + h, z), (x - w / 2, y + h, z), uv=((0, 0), (1, 0), (1, -1), (0, -1))), dens=0, live='screen:' + name, cut=0)


def build(R):
    R.world = dict(place='lazy_river', bearing=35, gain=1.0, low=dict(day_gold=(272, 14, .75), day_dawn=(150, 12, .40))); R.look = 'day_morning'; R.webp = 80; R.extra['sunFrom'] = [.75, 1.0]; R.cubes = True; R.volume = (0, 0, 30, 30, 2.0, [.4, 1.4, 3.2, 6.0]); R.cell = 70; R.steps = .12
    R.coarse = dict(twice={k: (4, None) for k in ('crests_w', 'crests_e')})      # phones
    R.layers = {'day_noon': dict(spp=24, less=2), 'day_night': dict(spp=24, less=2, gain=1.5), 'day_morning': dict(spp=14), 'day_gold': dict(spp=24, less=2, gain=(2.8, 2.25, 1.85)), 'day_dusk': dict(spp=24, less=2, gain=(1.6, 1.45, 1.6)), 'day_dawn': dict(spp=14, gain=(2.4, 2.1, 2.0)), **{'lamp_' + k: dict(spp=32, less=2, gain=g) for k, g in (('streets', 1.0), ('floods', .8), ('signs', .85))}}
    R.probes = [((15.5, 2.4, 9), (-40, 0, -14), (70, 40, 60)), ((15.5, 2.4, 20), (-40, 0, -14), (70, 40, 60))]; R.camera = {'open': True}; R.signed = ['beach_club']; R.keep = ['birdFlock', 'firePitLounge:live:0', 'tikiTorch:live:0', 'raveStage:live:0.0625', 'raveJet:live:0.05', 'laserFan:live', 'lightPools:live', 'beachFloor:live:0', 'raveWands:live:0.025', 'ravePuppet:live:0.04', 'raveOrb:live:0.05', 'poolGary:live:0.025']
    R.extra['materials'] = {'glow_letters': {'color': [.94, .92, 1], 'emit': [1.7, 1.6, 1.9], 'metal': 0, 'rough': .35}}; R.extra['ground'] = dict(middle=[15, 14], half=[17.4, 17], y=-.03); R.extra['grade'] = {'contrast': 1.20, 'bloom': .08}; R.extra['furnish'] = {'most': [2.5e4, 7e4], 'clear': .5}
    R.views = dict(game=((15.5, 3.2, 24.0), (15.5, 2.8, 8), 56), wide=((15, 5.2, 30.5), (15, 2.4, 10), 60), stage=((15.5, 2.4, 15.5), (15.5, 3.0, 4), 66), wing=((11.5, 2.4, 13), (6, 2.6, 4), 60), bar=((9.4, 2.0, 15), (3.6, 1.2, 15), 55), fire=((11, 2.2, 19), (6, .6, 23), 55), east=((18.6, 2.4, 18), (27, 1.4, 16), 60), south=((15.5, 2.6, 17), (15.5, .8, 30), 62), top=((15, 34, 15), (15, 0, 14.9), 58))
    H = R.hall = masonry.Hall((-1.6, -.6, -1.6), (31.6, 8.6, 30.4)); H.seeds = [(15.5, 3, 18)]; H.fields[''] = dict(common=[-.17, .17]); T = rave(H, club(H, shore(H)))
    ground(H, T); edges(R, H, T); stage_(R, H, T); pit(R, H, T); furnish(R); lamps(R)


def ground(H, T):
    P = Plan(H); X, Z = P.X, P.Z; P.put(np.ones(X.shape, bool), T.lawn, 0); beach = P.rect(2, 2, 28, 28); P.put(beach, T.sand); n = soft(X, Z, 2.4, 3); hard = P.rect(*BOARDS)
    P.put(beach & (n > .75), y=CELL); P.put(beach & (soft(X, Z, .55, 9, 2) > 1.45), y=-CELL); g = np.random.default_rng(12); s = [(g.uniform(5, 25), g.uniform(10.8, 26)) for _ in range(20)]
    P.put(trails(P, [wander(a, s[(i * 7 + 5) % 20], 50 + i, .7) for i, a in enumerate(s)], 5) & beach & ~hard, T.trod, 0); P.put(P.rect(13.6, 26.6, 17.4, 34), T.concrete, 0); P.put(P.rect(2.2, 2.2, 27.8, 10.2), T.steel, 0); P.put(P.rect(2.3, 2.3, 27.7, 10.1), T.boards, 0)
    for q in ((.9, 0, 2, 28), (28, 0, 29.1, 28), (2, 28.2, 13.6, 29), (17.4, 28.2, 28, 29), (.9, .9, 29.1, 2)): P.put(P.rect(*q), T.soil, .25)
    for q in BEDS: P.put(P.rect(*q), T.lime, .30); P.put(P.inner(q) > .15, T.soil, .25)
    P.pour()


def edges(R, H, T):
    for a, b in (((.7, .7), (14.9, .7)), ((15.1, .7), (29.3, .7))):
        with H.group('wall_n', back=0): garden_wall(H, T, a, b, h=1.45)
    for x in (.7, 29.3):
        for a, b in ((.5, 14.6), (14.6, 28.8)):
            with H.group(f'wall_{x:.0f}_{a:.0f}', cut=0): garden_wall(H, T, (x, a), (x, b), h=1.30)
    with H.group('wall_s', cut=0):
        for a, b in ((.5, 13.6), (17.4, 29.5)): H.box(a, 0, 29.0, b, .35, 29.3, T.grey); H.box(a, .35, 28.95, b, .40, 29.35, T.coping)
        for x0, x1 in ((2, 13.6), (17.4, 28)): H.box(x0, 0, 28, x1, .3, 28.2, T.grey); H.box(x0, .3, 27.95, x1, .35, 28.2, T.coping)
    for x in (1.9, 28): H.box(x, 0, 2, x + .1, .35, 28, T.coping)
    with H.group('crests_w'): [crest(H, T, .7, z, 1.30, 90) for z in (13, 22)]
    with H.group('crests_e'): [crest(H, T, 29.3, z, 1.30, 90) for z in (13, 22)]


def stage_(R, H, T):
    K = T.steel1; x = 15.5
    with H.group('rig', cut=0):
        for u in (2.6, 28.4):
            for z in (2.7, 9.6): truss(H, K, u, z, 0, 7.0, .2); H.box(u - .35, 0, z - .35, u + .35, .05, z + .35, K); H.box(u - .25, 6.8, z - .25, u + .25, 7.2, z + .25, T.black1)
        for z in (2.7, 9.6): rig(H, K, (2.8, 7.0, z), (28.2, 7.0, z))
        for u in (2.6, 9.4, 21.6, 28.4): rig(H, K, (u, 7.0, 2.9), (u, 7.0, 9.4), .15)
        rig(H, K, (9.55, 6.75, 5.2), (21.45, 6.75, 5.2), .15); [H.box(u - .025, 6.85, 5.175, u + .025, 6.9, 5.225, K) for u in (9.6, 15.5, 21.4)]
    with H.group('rig_l', lamp='lamp_signs', light=0, cut=0):
        for u, c in ((2.6, 0xff4fb8), (28.4, 0x35e0ff)):
            for z in (2.7, 9.6):
                for i in range(13): H.box(u - .05, .30 + i * .5, z - .05, u + .05, .30 + i * .5 + .34, z + .05, lit(H, (c, 0x9a5aff)[i % 2], 2.4))
        for i in range(32): H.box(3.0 + i * .79, 6.74, 9.575, 3.0 + i * .79 + .5, 6.79, 9.625, lit(H, (0xff4fb8, 0x9a5aff, 0x35e0ff, 0xffc04a)[i // 2 % 4], 2.0))
    with H.group('roof', cut=0, back=0): H.shape_(2.2, 7.2, 2.0, 28.8, 8.6, 7.2, T.membrane, lambda X, Y, Z: (lambda y: (Y < y) & (Y > y - .055))(7.30 + 1.15 * np.clip(1 - ((X - 15.5) / 13.4) ** 2, 0, 1) ** .8 * (.35 + .65 * np.clip((Z - 1.6) / 3.0, 0, 1))))
    with H.group('platform', cut=0): H.box(x - 10, 0, 3.0, x + 10, .50, 4.80, T.black1); H.box(x - 10, .475, 3.0, x + 10, .50, 4.85, K); H.box(x - 6.7, .5, 2.55, x + 6.7, 6.55, 2.85, T.black1); H.box(x - 6.75, 6.45, 2.5, x + 6.75, 6.60, 2.92, K); [H.box(x + s * 6.70 - .06, .5, 2.5, x + s * 6.70 + .06, 6.55, 2.92, K) for s in (-1, 1)]
    with H.group('platform_l', lamp='lamp_signs', light=0, cut=0):
        C = [lit(H, c, 1.5) for c in (0xff4fb8, 0x35e0ff, 0x9a5aff)]; [H.box(x + (i - 11.5) * .76 - .175, .10, 4.80, x + (i - 11.5) * .76 + .175, .35, 4.825, C[i % 3]) for i in range(24)]; H.box(x - 10, .425, 4.80, x + 10, .475, 4.825, lit(H, 0xff4fa8, 2.6))
    screen(R, 'rave_wall', x, .60, 2.862, 12.9, 5.75)
    for i, (r, c) in enumerate(((3.05, 0xff5ac0), (4.30, 0xb45aff), (5.55, 0x35d8e8))): arch(H, 'arch', x, .55, 4.0 - i * .30, r, c, T.black1)
    for s in (-1, 1):
        u = x + s * 8.2; n = 'rave_left' if s < 0 else 'rave_right'
        with H.group('wings', cut=0):
            H.box(u - 1.65, .5, 3.55, u + 1.65, 4.75, 3.85, T.black1); H.box(u - 1.70, 4.70, 3.50, u + 1.70, 4.80, 3.92, K); [truss(H, K, u + t * 1.85, 3.75, .5, 5.4, .125) for t in (-1, 1)]; rig(H, K, (u - 1.75, 5.25, 3.75), (u + 1.75, 5.25, 3.75), .125); H.box(u - .025 - s * 0, 5.0, 3.85, u + .025, 5.05, 5.0, K)
        screen(R, n, u, .675, 3.862, 3.1, 3.95)
    line_array(H, T, 5.6, 9.3, 6.35); line_array(H, T, 25.4, 9.3, 6.35); booth(R, H, T, x, 7.5, 3.4, 'MOONLIGHT', (150, 70, 250), (50, 214, 250)); words(R, 'MOONLIGHT', x, .53, 7.5 + .392, size=.40, depth=.02, mat='glow_letters', cut=0)
    words(R, 'MOONLIGHT', x, 6.05, 9.98, size=.62, depth=.05, mat='glow_letters', cut=0)      # hangs under the front truss, above every head
    for u in (x - 1.9, x + 1.9): R.add('enamel', box(u - .012, 6.60, 9.95, u + .012, 6.82, 9.98).tint(lin(0x15121a)), dens=0, cut=0)
    H.box(10.88, 0, 4.88, 20.12, .025, 5.0, K); H.box(10.88, 0, 9.0, 20.12, .025, 9.12, K); [H.box(u - .06, 0, 4.88, u + .06, .025, 9.12, K) for u in (10.94, 20.06)]
    for u, dz in ((9.4, 0), (12, 0), (19, 0), (21.6, 0)): H.box(u - .2, 0, 5.0, u + .2, .35, 5.4, T.black1); H.shape_(u - .15, .35, 5.05, u + .15, .475, 5.35, K, lambda X, Y, Z: np.hypot(X - u, Z - 5.2) < .11)
    podium(H, T, 8, 9.4, 0x35e0ff, 3, 'podium_w'); podium(H, T, 23, 9.4, 0xff5ac8, 7, 'podium_e')


def pit(R, H, T):
    barrier(H, T, 5.2, 12.7, 10.8); barrier(H, T, 18.3, 24.8, 10.8); neonbar(R, H, T, 4, 15, 90, 0xff4fb8, 0x35e0ff, 'bar_w'); neonbar(R, H, T, 26, 15, -90, 0x35e0ff, 0xff4fb8, 'bar_e')
    keep = T.linen1; T.linen1 = T.velvet1; R.fires = [firepit(R, H, T, 6.6, 22.6, k='_w'), firepit(R, H, T, 24, 22.6, k='_e', pillows=(50, -58, -125))]; T.linen1 = keep
    with H.group('masts', cut=1, gives=1): [mast(H, T, u, 19.6, 3.2, T.bamboo1) for u in (3.3, 10.3, 19.9, 26.9)]
    keep, T.milk1 = T.milk1, H.look([0xff4fb8, 0x35e0ff, 0xffe04a], lambda i, j, k: np.mod((i + 6) // 28, 3) + 0 * j + 0 * k, grain=1, rough=.4, glow=2.6, vary=0)
    for m, (a, b) in enumerate(((3.3, 10.3), (19.9, 26.9))):
        with H.group(f'bulbs_{m}', cut=1, light=0):
            for i, p in enumerate(festoon(H, T, (a, 3.15, 19.6), (b, 3.15, 19.6), .45, small=True)): R.lamp('point', 'lamp_streets', at=p, power=5, radius=.12, color=((1, .52, .78), (.5, .86, 1), (1, .84, .5))[i % 3])
    for i, u in enumerate((8.4, 22.6, 21.3)): z = (14.6, 14.4, 19)[i]; h = (3.1, 3.0, 2.9)[i]; H.shape_(u - .45, -.05, z - .45, u + .45, .15, z + .45, T.sand, lambda X, Y, Z: Y < .14 * np.clip(1 - ((X - u) ** 2 + (Z - z) ** 2) / .18, 0, 1)); H.box(u - .025, 0, z - .025, u + .025, h, z + .025, T.bamboo1)

    T.milk1 = keep


def furnish(R):
    def put(name, *spots, cut=None, **k):
        R.thing(name, **k, **({} if cut is None else {'cut': cut}))
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)
    put('rave_speaker', (4.6, 6.2, 12), (26.4, 6.2, -12)); put('club_speaker', (9.2, 8.6, 8), (21.8, 8.6, -8)); put('light_tower', (1.35, 12.4, 150), (28.65, 12.4, 210), (1.35, 25.0, 130), (28.65, 25.0, 230), lamp='lamp_floods', cut=0); put('road_case', (5.0, 4.4, 90), (26.2, 4.4, 80)); put('moving_head', *[(u, 9.6, 0, 1, 6.80) for u in (7.4, 9.2, 11, 12.6, 18.4, 20, 21.8, 23.6)], *[(u, 5.2, 0, 1, 6.60) for u in (10.4, 12.8, 18.2, 20.6)], lamp='lamp_signs', cut=0); put('head_up', *[(15.5 + (i - 2.5) * 2.1, 4.2, 180, 1, .50) for i in range(6)], model='moving_head_up', lamp='lamp_signs', cut=0)
    put('stool_violet', *[(x, z) for x in (5.5, 24.5) for z in (14, 15, 16)], model='club_stool', tint=(.50, .32, .92), cut=0); put('glow_bucket', (8.6, 19.4), (21.2, 20.4, 60), (12.6, 24.8, 120), (18.4, 26.4, 200), lamp='lamp_signs', cut=0); put('totem_moon', (10.2, 18.2), lamp='lamp_signs'); put('totem_ray', (11.6, 24.6), lamp='lamp_signs'); put('board_times', (19.2, 24.2, -10)); put('glow_ball', (10.4, 14.3), (13.8, 21.6, 0, .94), lamp='lamp_signs', cut=0)
    put('fire_bowl_pit', *[(a, c, 0, 1.05, .12) for a, _, c in R.fires], model='fire_bowl', cut=0); put('tiki_torch', (13.6, 26.9), (17.4, 26.9), lamp='lamp_streets')
    palms(put, {'s': [(3.9, 10.9, 60), (3.8, 26.8, 10), (26.4, 26.8, 130)], 'm': [(26.2, 11.0, 240)]}, {'s': [(28.6, 14.2, 10), (1.4, 16, 60)], 'm': [(6.4, -1.6, 20), (23.6, -1.6, 140), (-1.6, 9, 40), (31.6, 9, 160), (1.4, 22.4, 80), (28.6, 20.4, 180)], 'l': [(1.0, -1.6, 0), (30.0, -1.4, 30), (-1.7, 20.5, 200), (31.4, 24, 100), (15.5, -2.2, 90)]})      # the second set stands behind the walls and is left out on phones
    put('hedge_high', *[(x, -.45 - .2 * (i % 2), 0, 1.6) for i, x in enumerate(np.arange(3, 28, 2.6))], model='hedge', cut=0); put('hedge_side', *[(s, z, 90, 1.5) for s in (.0, 30.0) for z in (2.2, 5.6, 9.0, 12.0, 15.5, 19.4, 22.8, 26.0)], model='hedge', cut=0, fine=1)
    g = np.random.default_rng(6); bed = {k: [] for k in ('shrub_round', 'bougainvillea', 'agave', 'grass_tuft', 'yucca', 'hedge_low', 'bed_bloom')}; names = ['bougainvillea', 'hedge_low', 'shrub_round', 'hedge_low', 'grass_tuft', 'bougainvillea', 'hedge_low', 'yucca', 'hedge_low', 'bougainvillea', 'hedge_low', 'hedge_low']; i = 0
    for x in (1.42, 28.6):
        for z in np.arange(1.6, 27.8, 1.15): n = names[i % 12]; i += 1; bed[n].append((x + g.normal() * .05, z + g.normal() * .1, 90 if n == 'hedge_low' else g.uniform(0, 360), g.uniform(.75, .95) * (.8 if n == 'bougainvillea' else 1), .25))
    for j, x in enumerate([*np.arange(2.6, 13.2, 1.05), *np.arange(17.8, 27.6, 1.05)]): bed['hedge_low' if j % 3 else 'grass_tuft'].append((x, 28.6, 0, .9, .25))
    for q in BEDS:
        n = max(2, round((q[2] - q[0]) / .55)); c = (q[1] + q[3]) / 2; w = (q[3] - q[1]) * .22
        for j in range(n): x = q[0] + (j + .5) * (q[2] - q[0]) / n; k = (j + int(q[0])) % 4; bed[('bed_bloom', 'grass_tuft', 'bougainvillea', 'agave')[k] if k < 3 or int(q[0]) % 2 else 'bed_bloom'].append((x, c + (w if j % 2 else -w), 70 * j, (.95, .8, .62, .62)[k], .25))
    for n, q in bed.items():      # every second plant stands only where graphics are fine: a phone draws a quarter
        k = 3 if n == 'bougainvillea' else 2; more_ = [v for i, v in enumerate(q) if i % k]
        for part, name, more in ((q[::k], n, {'fine': 1} if n in ('grass_tuft', 'yucca', 'agave', 'shrub_round') else {}), (more_, n + '_2', {'fine': 1})): part and put(name, *part, model=n, cut=0, **more)


def lamps(R):
    mix = lambda c, k=.75: tuple(np.array(c) * k + 1 - k)
    D_PINK, D_VIOLET, D_BLUE = (1, .10, .46), (.42, .13, 1), (.06, .46, 1)      # ordered from left to right: neighbours blend to a third colour, never to white
    # heads on the front beam: two rows of coloured pools over the pit
    for i, u in enumerate((7.4, 9.2, 11, 12.6, 18.4, 20, 21.8, 23.6)): R.lamp('spot', 'lamp_signs', at=(u, 6.4, 9.75), to=((u - 15.5) * .06, -1, .55 + .42 * (i % 3)), power=170, angle=38, blend=.6, radius=.08, color=(D_PINK, D_PINK, D_VIOLET, D_VIOLET, D_VIOLET, D_VIOLET, D_BLUE, D_BLUE)[i])
    for i, u in enumerate((10.4, 12.8, 18.2, 20.6)): R.lamp('spot', 'lamp_floods', at=(u, 6.2, 5.4), to=((15.5 - u) * .10, -1, .25), power=110, angle=70, blend=.8, radius=.10, color=WARM)
    for u in (6.0, 11.5, 19.5, 25.0): R.lamp('spot', 'lamp_floods', at=(u, 6.7, 9.9), to=((15.5 - u) * .04, -1, 1.35), power=52, angle=70, blend=.9, radius=.14, color=(1, .80, .74))
    # the light towers at the sides: colour over the sand, one a corner
    for i, (x, z) in enumerate(((1.6, 12.4), (28.4, 12.4), (1.6, 25.0), (28.4, 25.0))): R.lamp('spot', 'lamp_signs', at=(x, 5.0, z), to=((15.5 - x) * .11, -1, (18 - z) * .09), power=190, angle=66, blend=.9, radius=.12, color=(D_PINK, D_BLUE, D_VIOLET, D_PINK)[i]); R.lamp('spot', 'lamp_floods', at=(x, 5.1, z), to=((15.5 - x) * .07, -1, (18 - z) * .05), power=20, angle=84, blend=.9, radius=.12, color=(1, .84, .70))
    # towers, roof and palms from below
    for u, c in ((2.6, PINK), (28.4, CYAN)): [R.lamp('spot', 'lamp_signs', at=(u + (15.5 - u) * .03, .35, z + .45), to=(0, 1, -.06), power=60, angle=34, blend=.9, radius=.06, color=mix(c)) for z in (2.7, 9.6)]
    for u, c in ((6.0, VIOLET), (11.0, PINK), (20.0, CYAN), (25.0, VIOLET)): R.lamp('spot', 'lamp_signs', at=(u, .7, 5.3), to=(0, 1, .05), power=130, angle=86, blend=.9, radius=.12, color=mix(c))
    R.lamp('area', 'lamp_signs', at=(15.5, 3.4, 3.1), to=(0, -.12, 1), power=260, size=(12, 5), color=(.88, .52, .95)); [R.lamp('area', 'lamp_signs', at=(15.5 + s * 8.2, 2.7, 4.0), to=(0, -.1, 1), power=60, size=(3, 3.6), color=(.66, .62, 1)) for s in (-1, 1)]
    R.lamp('spot', 'lamp_floods', at=(15.5, 6.2, 5.6), to=(0, -.85, -.55), power=70, angle=64, blend=.9, radius=.1, color=(1, .84, .80))
    for i, (x, z) in enumerate(((3.9, 10.9), (26.2, 11.0), (3.8, 26.8), (26.4, 26.8), (1.4, 16), (28.6, 20.4), (28.6, 14.2), (1.4, 22.4))): R.lamp('spot', 'lamp_floods', at=(x + .35, .40, z + .40), to=(-.03, 1, -.05), power=16, angle=50, blend=.9, radius=.05, color=mix((PINK, CYAN, HOT, VIOLET)[i % 4], .6))
    for x, z in ((13.6, 26.9), (17.4, 26.9)): R.lamp('point', 'lamp_streets', at=(x, 1.95, z), power=7, radius=.08, color=(1, .56, .24))
