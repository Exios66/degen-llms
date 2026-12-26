"""The wave pool at Mandalay Bay in cubes: a beach of trodden sand round a sea with surf, broad walks of concrete, the stage on the wave wall, rocks with bowls of clay, a grotto with falls, the slide on its small temple, huts, a stand for towels,
long rows of white loungers and closed red parasols, slender palms; the town behind the garden wall. The plan is the walk's (docs/rpg/js/world3d/rooms/pool.js). The water itself is the game's (docs/js/gfx/surf.js)."""
import math
import numpy as np
from shapes import at, box, letters, tube
import masonry
from masonry import CELL, dice, noise, speck
from cubes_shore import *

WALKS = [(12, 2, 17, 6), (4, 4, 12, 6), (4, 6, 6, 22), (2, 14, 4, 17), (6, 20, 26, 22), (24, 14, 26, 20), (26, 14, 28, 17), (14, 22, 17, 28), (14, -4, 17, 2), (-4, 14, 2, 17), (28, 14, 34, 17), (14, 28, 17, 32)]
SEA = (8, 6, 22, 14); COVE_ = (17, 4, 25, 6); WARM, HOT, MOON = (1, .82, .60), (1, .74, .46), (.80, .90, 1)
SLIDE = [[0.2, 4.0, 0.9], [1.7, 3.8, 0.6], [3.6, 3.4, -0.25], [5.2, 2.95, 0.1], [5.9, 2.5, 1.5], [4.9, 2.08, 2.7], [3.6, 1.72, 2.0], [3.7, 1.3, 0.7], [4.9, 0.85, 0.15], [6.0, 0.42, 0.5], [7.0, 0.16, 1.1]]


def build(R):
    R.world = dict(place='mandalay_beach', bearing=220, gain=1.0, low=dict(day_gold=(250, 14, .58), day_dawn=(132, 12, .40))); R.look = 'day_morning'; R.webp = 80; R.extra['sunFrom'] = [.75, 1.0, .4]; R.chunk = 14.; R.cubes = True; R.volume = (0, 0, 30, 30, 2.0, [.4, 1.4, 3.2, 6.0]); R.cell = 70
    R.layers = {'day_noon': dict(spp=24, less=2), 'day_night': dict(spp=24, less=2, gain=1.5), 'day_morning': dict(spp=14), 'day_gold': dict(spp=24, less=2, gain=(3.95, 3.25, 2.55)), 'day_dusk': dict(spp=24, less=2, gain=1.5), 'day_dawn': dict(spp=14, gain=(2.4, 2.15, 1.9)), **{'lamp_' + k: dict(spp=32, less=2, gain=g) for k, g in (('windows', 2.2), ('streets', 3.4), ('floods', 3.4), ('signs', 1.8))}}
    R.probes = [((15, 2.4, 17.5), (-40, 0, -14), (70, 40, 60))]; R.camera = {'open': True}; R.signed = ['cabana_row']; R.keep = ['surf:live', 'birdFlock', 'poolFin:live:0.03', 'poolFloat:live:0.05', 'poolGary:live:0.025', 'poolSlide:live', 'grottoFalls:live']; R.coarse = dict(least=dict(stage=3))
    R.extra['ground'] = dict(middle=[15, 14], half=[17.4, 17], y=-.03); R.extra['grade'] = {'contrast': 1.12, 'bloom': .1}; R.extra['furnish'] = {'most': [4.5e4, 3.0e4], 'clear': .5}
    R.views = dict(game=((15.5, 3.2, 21.6), (15.5, 1.2, 12), 46), wide=((15, 5.2, 30.5), (15, 1.2, 12), 58), stage=((10.5, 2.4, 11), (9, 1.4, 3), 50), grotto=((19.5, 2.6, 11.5), (21, 1.4, 3), 50), slide=((8.5, 2.6, 14.5), (4, 2.6, 7), 52), sand=((11, 2.4, 18.2), (12.5, 0, 14.4), 50), west=((8.4, 1.8, 14.9), (1, 1.4, 15.4), 55), east=((21, 2.6, 19), (28, 1.4, 15), 55), kiosk=((21, 2.4, 13.5), (26.5, 1.3, 8.4), 50), huts=((21, 2.8, 26.5), (27, 1.2, 22.5), 50), porch=((15.5, 3.0, 9.6), (15.5, 1.3, -1), 50), cabanas=((24.5, 3.0, 22.5), (28.5, 1.2, 15), 50), reef=((5, 3.0, 22), (4.4, 1.3, 14.5), 50), signpost=((15, 3.0, 32), (16.5, 1.2, 24), 50), south=((15.5, 2.6, 21), (15.5, .8, 30), 60), top=((15, 34, 15), (15, 0, 14.9), 58))
    H = R.hall = masonry.Hall((-2.4, -.6, -3.0), (32.4, 7.6, 31.0)); H.seeds = [(15.5, 5, 12)]; H.fields[''] = dict(common=[-.17, .17]); T = shore(H)
    ground(H, T); edges(R, H, T); shoreside(R, H, T); north(R, H, T); sides(R, H, T); strings(R, H, T); furnish(R); lamps(R)


def words(R, t, x, y, z, r=0, size=.2, depth=.018, mat='bronze', font='marc', **k): R.add(mat, at(at(letters(t, size, depth, font, res=2), 0, 0, .004), x, y, z, r), dens=0, **k)


# ── the ground ──
def dimples(i, j, k):
    """trodden dry sand: broad clouds, and a relief of small hollows lit from one side, as tones"""
    h = lambda a, b: noise(a / 6.5, 0 * j, b / 6.5, 61) + .55 * noise(a / 3.1, 0 * j, b / 3.1, 62)
    return np.clip(np.floor(3 + 1.3 * noise(i / 36, 0 * j, k / 36, 63) + 2.6 * (h(i, k) - h(i + 1, k + 1)) + .8 * (dice(i, j, k, 64) - .5)), 0, 5)


def ground(H, T):
    P = Plan(H); X, Z = P.X, P.Z; P.put(np.ones(X.shape, bool), T.lawn, 0); beach = P.rect(2, .9, 28, 28); P.put(beach, T.sand); n = soft(X, Z, 2.4, 3); sea = P.far(SEA); front = (Z > 13) & (X > 6.4) & (X < 23.6); shore_ = sea + .28 * soft(X, Z * .3, 1.6, 7)
    wet, damp = front & (shore_ < .95), front & (shore_ < 1.7); walk = P.inner(*WALKS) > 0
    # The sand is level and its hollows, prints and tyre marks are painted on it: a step of 2.5 cm would show a face as large as a finger to every low lamp, and glint at night
    T.sand = H.look([0xc9b48d, 0xd5c29d, 0xdecca9, 0xe5d5b4, 0xecdfc3, 0xf2e8d2], dimples, rough=.95, vary=.05); T.trod = H.look([0xc8b28a, 0xd0bc96, 0xd8c6a2], speck([1, 2, 1], 9), rough=.95, vary=.05); free = beach & ~damp
    g = np.random.default_rng(12); spots = [(6.9, 22.6), (8.7, 24.5), (5, 25), (8.2, 27), (12, 24.3), (13.4, 26.5), (18.4, 24.8), (20.4, 25.0), (22.3, 24.7), (25.2, 24.6), (25.4, 22.6), (18.9, 22.4), (23, 26.2), (12.4, 19.7), (8, 19.7), (19, 19.7), (22.5, 19.7), (14.3, 17.4), (16.8, 17.8), (14.2, 15.2), (16.9, 15.0), (19.2, 15.6), (9.2, 15.2), (12.4, 15.3), (7.2, 14.2), (7.0, 10), (3.0, 11.6), (3.0, 16.0), (3.3, 21.5), (26.8, 10.2), (26.9, 13.8), (25.2, 8.4), (26.9, 18.8), (23.2, 15.6), (21.4, 15.6), (17.4, 19.4)]
    ways = [wander(a, spots[int(g.integers(len(spots)))], 50 + i, .5) for i, a in enumerate(spots[::2])] + [wander((x, 15.7 + .5 * g.random()), (x + g.uniform(3, 7), 15.5 + .7 * g.random()), 200 + i, .3) for i, x in enumerate((7, 9, 12.5, 15, 17))] + [wander((6.6, 27.4), (10, 24.6), 220 + i, 1.2) for i in range(5)]
    prints = trails(P, ways, 5); P.put(prints & beach & ~walk & ~wet, T.trod); P.put(damp & ~wet & ~prints, T.damp, 0); P.put(wet, T.wet, 0); late = trails(P, [wander((9, 14.9), (13.4, 14.6), 301, .2), wander((21, 14.7), (17, 14.9), 302, .2), wander((15.4, 16), (15.6, 14.4), 303, .1)], 6); P.put(late & wet, T.damp)
    for x in (26.05, 27.15):      # the tyres of the patrol
        t = np.abs(X - x - .12 * np.sin(Z * .9)); m = beach & (t < .11) & (Z > 6.2) & (Z < 13.9) & ~walk; P.put(m & (np.mod(np.floor(Z / E) + np.floor(np.abs(X - x) / E), 3) < 2), T.trod)
    # walks of concrete, and the sand that has drifted over them
    d = P.inner(*WALKS); P.put(walk, T.concrete, 0); joint = lambda v, s: np.mod(np.floor(v / E + 1e-6), s) == 0; P.put(walk & (joint(X, 52) | joint(Z, 41)), T.joint); drift = walk & beach & (d < .02 + .50 * np.clip(soft(X, Z, 1.5, 21) + .12, 0, 1) + .10 * soft(X, Z, .3, 23)); P.put(drift, T.sand); P.put(prints & walk & (d > .5) & (d < .9) & (n > .1), T.sand)
    # the sea and its bed, a rim of stone on three sides
    rim = (P.far(SEA, COVE_) < .30) & (Z < 13.3); P.put(rim, T.coping, 0); P.put(P.rect(*SEA), T.bed, bed_at(Z - 14) + 1e-3); P.put(P.rect(*COVE_), T.bed, -.5); m = P.rect(8, 6, 22, 14.4) & (Z > 11.6); P.put(m, T.wet)
    # beds along the garden walls
    for q in ((.9, 0, 2, 14), (.9, 17, 2, 28), (28, 0, 29.1, 14), (28, 17, 29.1, 28), (2, 28.2, 14, 29), (17, 28.2, 28, 29)): P.put(P.rect(*q), T.soil, .25)
    for q in ((2.2, 18.3, 3.6, 20.8), (26.2, 3.6, 27.9, 5.2), (2.1, 26.1, 4.3, 27.5), (11.6, 26.7, 13.6, 27.7)):
        m = P.rect(*q); P.put(m, T.lime, .25); P.put(P.inner(q) > .15, T.soil, .2)
    P.pour()


def edges(R, H, T):
    g = np.random.default_rng(4)
    for x0, z0, x1, z1 in ((7.8, 6.3, 7.8, 12.9), (22.2, 6.3, 22.2, 12.9), (22.6, 6.15, 24.9, 6.15), (25.15, 4.3, 25.15, 6.1)):
        L = math.hypot(x1 - x0, z1 - z0); n = round(L / .46)
        with H.group('stones', dear=.3): [rock(H, T.rock, x0 + (x1 - x0) * (i + .5) / n + g.normal() * .03, -.02, z0 + (z1 - z0) * (i + .5) / n + g.normal() * .03, .66, .28 + .10 * g.random(), .58, 400 + i + int(x0 * 7), .2) for i in range(n)]
    with H.group('wavewall'): wave_wall(H, T, 9.3, 5.92, 2.6); wave_wall(H, T, 14.7, 5.92, 4.6)
    # the garden wall with its crests; low towards the guest's eye
    for a, b in (((.7, .7), (12.9, .7)), ((18.1, .7), (29.3, .7))):
        with H.group('garden', cut=0, dear=.25): garden_wall(H, T, a, b)
    for x in (.7, 29.3):
        for a, b in ((.5, 13.6), (17.4, 28.8)):
            with H.group('garden', cut=0, dear=.25): garden_wall(H, T, (x, a), (x, b))
    with H.group('garden', cut=0):
        for a, b in ((.5, 13.6), (17.4, 29.5)): H.box(a, 0, 29.0, b, .35, 29.3, T.grey); H.box(a, .35, 28.95, b, .40, 29.35, T.coping)
        for x0, x1 in ((2, 13.6), (17.4, 28)): H.box(x0, 0, 28, x1, .3, 28.2, T.grey); H.box(x0, .3, 27.95, x1, .35, 28.2, T.coping)
    for x, z0, z1 in ((1.9, .9, 13.6), (1.9, 17.4, 28), (28, .9, 13.6), (28, 17.4, 28)): H.box(x, 0, z0, x + .1, .35, z1, T.coping)
    with H.group('crests', cut=0, dear=.3):
        for x in (11.6, 19.2, 24): crest(H, T, x, .7, 1.10)
        for x in (.7, 29.3): [crest(H, T, x, z, 1.10, 90) for z in (9, 21)]


def shoreside(R, H, T):
    with H.group('castles', dear=1.5): sand_resort(H, T, 15.4, 16.6)
    with H.group('castle_s', dear=2): sand_castle(H, T, 20.4, 26.5); buried(H, T, 24.9, 26.3)


def buried(H, T, x, z):
    """somebody who said "just for a minute": a long mound with a keep on it, a straw hat at one end, toes at the other"""
    a = math.radians(24); s, c = math.sin(a), math.cos(a); P = lambda u, v: (x + u * c + v * s, z - u * s + v * c); H.shape_(x - 1.2, 0, z - 1.2, x + 1.2, .5, z + 1.2, T.castle, lambda X, Y, Z: (lambda p, q: Y <= .36 * np.clip(1 - (p / .52) ** 2 - (q / 1.02) ** 2 + .08 * noise(X / .25, 0 * X, Z / .25, 4), 0, 1) ** .6)((X - x) * c - (Z - z) * s, (X - x) * s + (Z - z) * c))
    p = P(0, .15); [turret(H, T, p[0] + i * .16, p[1] + j * .16, .06, .25, .28, False) for i in (-1, 1) for j in (-1, 1)]; H.box(p[0] - .15, .25, p[1] - .15, p[0] + .15, .50, p[1] + .15, T.castle1); flag(H, T, *p, .5, .3)
    straw = T.H.look([0xd8b878, 0xc9a660], lambda i, j, k: (i + k) % 2, grain=1, rough=.9, vary=.05); h = P(0, -1.02); H.shape_(h[0] - .4, 0, h[1] - .4, h[0] + .4, .4, h[1] + .4, straw, lambda X, Y, Z: (lambda r: ((r < .31) & (Y > .15) & (Y < .20)) | ((r < .16) & (Y >= .20) & (Y < .325)))(np.hypot(X - h[0], Z - h[1]))); H.shape_(h[0] - .2, .20, h[1] - .2, h[0] + .2, .25, h[1] + .2, T.red1, lambda X, Y, Z: np.hypot(X - h[0], Z - h[1]) < .17); mound(H, T, *h, .30, .28, .15, 8)
    skin = T.H.look([0xd9a27c], grain=1, rough=.6, vary=.03)
    for e in (-1, 1):
        for i in range(4): t = P(e * (.07 + i * .05), 1.0); H.box(t[0] - .025, .1, t[1] - .025, t[0] + .025, .30 - .025 * i, t[1] + .025, skin)


# ── the north side ──
def north(R, H, T):
    with H.group('rocks_w', cut=1, back=0, dear=.6): bowls = heap(H, T, 4.4, .0, 6.4, 3.0, 3, 3, bowls='bowls')
    with H.group('rocks_e', cut=1, back=0, dear=.6): bowls += heap(H, T, 26.6, .4, 5.0, 2.6, 8, 2, bowls='bowls')
    R.bowls = bowls
    with H.group('gate', cut=1): gate(H, T, 15.5, 1.6)
    words(R, 'MANDALAY BAY BEACH', 15.5, 2.40, 1.78, size=.20, depth=.02, mat='enamel')
    with H.group('bowls', dear=.6), H.group('stage', cut=1, dear=.8): can = stage(H, T, 8.8, 3.1)
    words(R, 'MANDALAY BAY', 8.8, 2.255, 4.56, size=.21, depth=.012, mat='enamel')
    for x, y, z in can: R.lamp('spot', 'lamp_signs', at=(x, y, z), to=(-(x - 8.8) * .12, -.75, -.9), power=12, angle=74, blend=.8, radius=.05, color=(1, .74, .48) if round(x * 10) % 2 else (.70, .56, 1))
    R.lamp('area', 'lamp_signs', at=(8.8, 2.35, 4.2), to=(0, -.55, -1), power=16, size=(4.4, .2), color=WARM)
    grotto(R, H, T); porch(R, H, T)
    with H.group('tower', cut=1): tower(H, T, 3.1, 7.3)
    with H.group('slide', cut=1, dear=5):
        R.coarse['twice'] = dict(slide=(3, T.glaze.ids()), rocks_w=(4, None, 4), rocks_e=(4, None, 4), stones=(4, None, 4), reefgate=(4, None, 4), crests=(4, None), grotto=(4, None))
        Q = trough(H, T, [(3.1 + a, b, 7.3 + c) for a, b, c in SLIDE], wall=.11)
        for k in (72, 200, 336): x, y, z = Q[k]; x, z = (round(v / .1) * .1 for v in (x, z)); H.box(x - .15, -.6, z - .15, x + .15, y - .65, z + .15, T.temple); H.box(x - .2, y - .75, z - .2, x + .2, y - .55, z + .2, T.temple_pale, 'empty')


def porch(R, H, T):
    """what lies behind the gate: the way goes on to the hotel's garden door, a front of cream with a lit pair of doors under a small roof"""
    x, z = 15.5, -2.1
    with H.group('porch', cut=0):
        H.box(x - 2.4, 0, -3.0, x + 2.4, 2.7, z, T.cream); H.box(x - 2.45, 0, -3.0, x + 2.45, .25, z + .05, T.lime); w = H.wall(x, 0, z, 0); w.box(-1.1, 0, -.4, 1.1, 2.15, 0, None); w.box(-1.1, 0, -.45, 1.1, 2.15, -.4, T.mouth)
        for s in (-1, 1):
            H.box(x + s * 1.35 - .2, 0, z, x + s * 1.35 + .2, 2.45, z + .3, T.cream); H.box(x + s * 1.35 - .25, 0, z, x + s * 1.35 + .25, .3, z + .35, T.lime); H.box(x + s * 1.35 - .25, 2.3, z, x + s * 1.35 + .25, 2.45, z + .35, T.temple_pale)
            for a, b, c, d in ((0, 0, .05, 2.15), (1.05, 0, 1.1, 2.15), (0, 0, 1.1, .3), (0, 2.05, 1.1, 2.15), (0, 1.0, 1.1, 1.05), (.5, .3, .55, 2.05)): w.box(min(s * a, s * c), b, -.35, max(s * a, s * c), d, -.25, T.bronze)
            f = H.wall(x + s * 1.35, 0, z + .3, 0); f.cells(-1, q_(1.95), 0, 1, q_(2.0), 4, T.bronze1); f.cells(-3, q_(1.65), 1, 3, q_(1.95), 7, T.bronze1); H.box(x + s * 2.1 - .2, .3, z, x + s * 2.1 + .2, .35, z + .05, T.temple_pale); pot(H, T, x + s * 2.05, 0, z + .42, .34)
        t = tiers(H, T.cream, x, z - .3, 3.4, .9, 2.45, 3, .15, .15, .20, T.temple_pale); H.box(x - 2.45, 2.7, -3.0, x + 2.45, 2.8, z + .05, T.coping)
        with H.group('porch_l', lamp='lamp_windows', light=0): w.box(-1.05, .3, -.40, 1.05, 2.05, -.35, H.look([0x9c7440, 0xa67d48, 0x936b3a], lambda i, j, k: np.clip(2 - j // 14 % 3 + 0 * i, 0, 2), rough=.3, glow=4.5, vary=.03))
        with H.group('porch_w', lamp='lamp_streets', light=0): [H.wall(x + s * 1.35, 0, z + .3, 0).cells(-2, q_(1.70), 2, 2, q_(1.90), 8, T.milk1) for s in (-1, 1)]
    R.lamp('area', 'lamp_windows', at=(x, 1.3, z + .1), to=(0, -.25, 1), power=16, size=(1.9, 1.7), color=WARM)
    for s in (-1, 1): R.lamp('point', 'lamp_streets', at=(x + s * 1.35, 1.8, z + .75), power=2.2, radius=.08, color=WARM)


def grotto(R, H, T):
    """a stepped cliff with three mouths, what stands in front in finer cubes than what is behind; the falls themselves are the game's (grottoFalls): sheets at z 3.75, x 21, 18.76 and 23.2"""
    x, z = 21.0, 3.6; w = 8.6; g = np.random.default_rng(9)
    with H.group('grotto', cut=1, back=0):
        for i in range(9): u = (i + .5) / 9 - .5; crown = 1 - abs(u) ** 1.6 * 2.4; end = i in (0, 8); rock(H, T.cliff, x + u * w * (.82 if end else .95), 0, 2.0 - .3 * (i % 2), 1.6 if end else 2.3, 1.9 + crown * 1.6 + .3 * g.random(), 1.9, 700 + i, .35)
        for a, h in ((-w * .395, 1.5), (-w * .135, 2.3), (w * .13, 2.2), (w * .41, 1.4)): rock(H, T.cliff, x + a, -.3, z - .35, 1.25, h, 1.4, 720 + int(h * 10), .3, cut=.075)
        for a, y, f in ((0, 2.62, 1.5), (-w * .26, 1.85, .95), (w * .255, 1.75, 1.05)):      # lip, dark mouth, basin of the fall
            H.box(x + a - f / 2 - .1, -.6, 3.0, x + a + f / 2 + .1, y - .1, 3.75, None); H.box(x + a - f / 2 - .1, -.6, 2.7, x + a + f / 2 + .1, y - .1, 3.0, T.cliff); H.box(x + a - f / 2 - .3, y - .1, 2.6, x + a + f / 2 + .3, y + .1, 3.6, T.cliff); H.box(x + a - f / 2, y + .1, 2.7, x + a + f / 2, y + .15, 3.65, T.glaze); [H.box(x + a + s * (f / 2 + .2) - .15, y + .1, 2.7, x + a + s * (f / 2 + .2) + .15, y + .3, 3.6, T.cliff) for s in (-1, 1)]
        for i in range(12): s = .5 + .5 * g.random(); u = g.uniform(-.44, .46); rock(H, T.cliff, x + u * w, -.45, 4.15 + .45 * g.random(), s * 1.4, s * .95, s * 1.1, 740 + i, .2, cut=.05)
    for a, f in ((0, 1.5), (-w * .26, .95), (w * .255, 1.05)): R.lamp('area', 'lamp_floods', at=(x + a, .05, 4.5), to=(0, .6, -.8), power=3.4 * f, size=(f, .3), color=(.36, .86, 1))


# ── both sides ──
def top_at(H, x, z): col = H.grid[H.c(x, 0), :, H.c(z, 2)]; return (np.nonzero(col)[0].max() + 1 + H.lo[1]) * CELL


def sides(R, H, T):
    with H.group('reefgate', cut=1, dear=4):      # the way down to the reef: an arch of rock, blue light inside
        for z, s in ((13.55, 1), (17.45, 2)): rock(H, T.rock, 1.0, 0, z, 2.2, 3.1, 1.5, 860 + s, .3); rock(H, T.rock, 1.9, 0, z - .3 + .6 * (s - 1), 1.1, 1.4, 1.1, 870 + s, .25)
        rock(H, T.rock, .6, 2.45, 15.5, 2.3, 1.15, 4.4, 881, .3); H.shape_(-1.6, 0, 14.1, 2.6, 2.55, 16.9, None, lambda X, Y, Z: Y < 1.5 + 1.0 * np.sqrt(np.clip(1 - ((Z - 15.5) / 1.35) ** 2, 0, 1))); H.box(-2.4, 0, 13.4, -1.6, 3.3, 17.6, T.rock)
        w = H.wall(-1.6, 0, 15.5, 90); w.box(-1.1, .3, -.2, 1.1, 2.1, 0, None); w.box(-1.1, .3, -.2, 1.1, 2.1, -.15, T.mouth);
        with H.group('reef_l', lamp='lamp_signs', light=0): w.box(-1.05, .35, -.15, 1.05, 2.05, -.1, T.deep_glow)
    R.lamp('area', 'lamp_signs', at=(-1.4, 1.2, 15.5), to=(1, -.1, 0), power=9, size=(2, 1.6), color=(.25, .65, 1))
    with H.group('kiosk', cut=1):      # boards of its two signs: no part of the rock, whose simple version is of large cubes
        H.box(1.45, 2.55, 14.4, 1.6, 2.95, 16.6, T.teak); H.box(1.6, 2.6, 14.45, 1.625, 2.9, 16.55, T.navy1)
        for a in (.85, 2.15): H.box(a - .05, 0, 18.35, a + .05, 2.2, 18.45, T.teak)
        H.box(.7, 1.6, 18.45, 2.3, 2.15, 18.5, T.navy); [H.box(.7, y, 18.45, 2.3, y + .05, 18.525, T.teak) for y in (1.55, 2.15)]
    words(R, 'Shark Reef', 1.5, 1.88, 18.51, 0, .25, .012, 'enamel')
    R.ledges = [(a, top_at(H, a, b), b) for a, b in ((.3, 17.7), (1.35, 17.95), (.9, 13.1), (.7, 16.2))]
    with H.group('cabana', cut=0):      # behind the way to the cabanas: one of them, its curtains drawn aside
        w = H.wall(31.5, 0, 15.5, -90); H.box(31.5, 0, 13.9, 32.4, .1, 17.1, T.deck); H.box(32.2, .1, 13.9, 32.4, 2.5, 17.1, T.cream)
        for u in (-1.6, -.05, 1.5): u == -.05 or w.box(u, 0, -.1, u + .1, 2.5, 0, T.cream)
        for a, b in ((-1.5, -.95), (.95, 1.5)): [w.cells(c, 4, -3 - int(1.5 + 1.4 * math.sin(c * .9)), c + 1, q_(2.35), -1, T.towels) for c in range(q_(a), q_(b))]
        w.box(-1.7, 2.35, -.9, 1.7, 2.5, .1, T.cream); w.box(-1.7, 2.2, .05, 1.7, 2.35, .1, T.navy); w.box(-1.6, 2.5, -.9, 1.6, 2.6, 0, T.navy); w.box(-1.45, 2.6, -.85, 1.45, 2.75, -.05, T.navy); w.box(-1.2, 2.75, -.75, 1.2, 2.9, -.15, T.navy); w.box(-.9, 2.9, -.65, .9, 3.05, -.25, T.navy); w.box(-.8, .1, -.65, .8, .45, -.2, T.cream); w.box(-.8, .45, -.68, .8, .85, -.6, T.cream); w.box(-.1, 2.05, -.35, .1, 2.35, -.15, T.bronze)
        with H.group('cabana_l', lamp='lamp_streets', light=0): w.box(-.1, 1.85, -.35, .1, 2.05, -.15, T.milk)
    R.lamp('point', 'lamp_streets', at=(31.7, 1.6, 15.5), power=5, radius=.12, color=WARM)
    with H.group('eastgate', cut=1): gate(H, T, 28.4, 15.5, 3.2, 2.3, -90)
    words(R, 'Cabanas', 28.21, 2.40, 15.5, -90, .20, .006, 'enamel')
    with H.group('kiosk', cut=1): kiosk(H, T, 26.5, 8.4, -90)
    words(R, 'TOWELS', 25.765, 2.08, 8.4, -90, .15, .012, 'iron', 'figb')
    with H.group('huts', cut=1): huts(H, T, 26.9, 22.4, -90)
    for x in (13.4, 17.6):
        with H.group('posts_s', cut=1): b = lambda e, y0, y1, k: H.box(x - .2 - e, y0, 28.8 - e, x + .2 + e, y1, 29.2 + e, k); b(0, 0, .8, T.temple); b(.05, 0, .15, T.temple); b(.05, .8, .85, T.temple_pale); tiers(H, T.temple, x, 29.0, .4, .4, .85, 2, .1, .1, .1, T.temple_pale)


def strings(R, H, T):
    """warm bulbs from palm to palm along both sides, over the stage and behind gate and grotto: a cord as thin as a finger, on it bulbs of 7.5 cm. They hang above the eye of whoever walks here (it stands at about 3.2 m)"""
    cord, sockets, bulbs = [], [], []; cube = lambda p, e, y0, y1: box(p[0] - e, p[1] + y0, p[2] - e, p[0] + e, p[1] + y1, p[2] + e)
    for a, b, sag in (((2.7, 4.75, 10.4), (6.5, 4.95, 15.2), .30), ((6.5, 4.95, 15.2), (2.8, 4.75, 18.4), .30), ((2.8, 4.75, 18.4), (3.5, 4.95, 23), .30), ((27.2, 4.95, 5.2), (25.65, 4.95, 13.4), .40), ((25.65, 4.95, 13.4), (27.2, 4.75, 17.9), .30), ((5.4, 5.0, 2.5), (12.2, 5.0, 2.5), .4), ((12.2, 5.0, 2.5), (18.6, 4.9, -2.0), .4), ((18.6, 4.9, -2.0), (27.2, 4.9, 5.2), .45)):
        a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a)[[0, 2]]); on = lambda t: a + (b - a) * t - np.array([0, 4 * sag * t * (1 - t), 0]); cord.append(tube([tuple(on(t)) for t in np.linspace(0, 1, 15)], .0125, 4, caps=False)); n = max(2, round(L / .55))
        for i in range(n): p = on((i + .5) / n); sockets.append(cube(p, .025, -.055, .015)); bulbs.append(cube(p, .0375, -.13, -.055))
        k = max(1, round(L / 2.2)); [R.lamp('point', 'lamp_streets', at=tuple(float(v) for v in on((i + .5) / k) - np.array([0, .3, 0])), power=5, radius=.12, color=HOT) for i in range(k)]
    R.add('iron', cord + sockets, dens=0, cut=0); R.add('glow_lamp', bulbs, dens=0, cut=0, lamp='lamp_streets')


# ── what stands about ──
def furnish(R):
    def put(name, *spots, cut=None, **k):
        R.thing(name, **k, **({} if cut is None else {'cut': cut}))
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)
    turn = lambda x, z, r, u: (x + math.cos(math.radians(r)) * u, z - math.sin(math.radians(r)) * u)
    up, flat, towel = [], [], []
    for x, z, r, n, u, t in ((10.2, 18.95, 180, 7, (1, 0, 1, 1, 0, 0, 1), (1,)), (20.7, 18.95, 180, 6, (0, 1, 1, 0, 1, 1), (2,)), (8.7, 23, 180, 8, (0, 0, 0, 1, 0, 0, 0, 0), ()), (22.3, 23.3, 180, 5, (0, 0, 1, 0, 0), ()), (6.75, 11.7, 90, 2, (1, 1), (0,)), (23.7, 8.7, -90, 5, (1, 1, 0, 1, 1), (2,))):
        for i in range(n):
            p = turn(x, z, r, (i - (n - 1) / 2) * 1.1); (up if u[i] else flat).append((*p, r)); i in t and towel.append((*turn(*p, r - 90, .30), r, .62, .36))
    put('lounger', *up); put('lounger_flat', *flat); put('lounger_red', *[(*turn(11.2, 16.8, 180, (i - 2) * 1.05), 180) for i in range(5)]); put('towel_flat', *towel, (6.9, 18.6, 80, .8), (12.6, 25.6, 172, .8)); put('towel_ace', (23.6, 27, 200, .8), model='towel_flat', tint=(1.0, .35, .35)); put('beach_bag', (7.5, 19.2, 40), (23.0, 27.5, 200), (13.2, 25.2, 90))
    put('parasol_closed', *[(x, z, 40 * i) for i, (x, z) in enumerate(((8.2, 17.6), (10.7, 17.6), (13.4, 17.4), (19, 17.75), (21.8, 17.8), (24.15, 17.4), (22.5, 6.3), (22.6, 11.2), (22.9, 27.4), (4.3, 24.3), (11, 24.3)))]); put('parasol_red', (6.9, 16.6), (24.9, 6.2, 20), (26, 24.7, 10), (3.4, 13.1, 5), crisp=1); put('parasol_cream', (24.8, 11.4, 12), crisp=1)
    put('wicker_pod', (22.9, 16.6, 180)); put('surf_rack', (2.8, 4.4, 90)); put('guard_chair', (20.3, 16.9, 180)); put('beach_buggy', (26.7, 12.1, 4)); put('ice_cart', (23.6, 13), crisp=1); put('lounger_stack', (25.9, 27, 90)); put('volley_net', (8.2, 25.8)); put('garden_sign', (18.95, 23.1, -30), near=2.8); put('reef_board', (1.75, 15.5, 90, 1, 2.53), cut=0); put('notice_pool', (7.4, 15.1, 14)); put('notice_reef', (3, 12.7)); put('notice_seen', (22.2, 14.9, -10)); put('pool_rails', (11.5, 5.95))
    put('beach_ball', (9.6, 25, 30, 1, 0), (17.2, 16.3, 100)); put('sand_bucket', (16.7, 17.0, 30), (18.8, 26.9, 0), (22.0, 27.0, 80), (24.2, 25.5, 120))
    posts = [(11 + (i - 1.5) * 1.8, 17.78) for i in range(4)] + [(23.4 + s * .9, 17.9) for s in (-1, 1)]; put('beach_post', *posts); put('beach_rope', *[(11 + (i - 1) * 1.8, 17.78) for i in range(3)], (23.4, 17.9))
    put('light_tower', (5.4, 2.5), (12.2, 2.5), lamp='lamp_floods'); put('lamp_mast', (6.5, 17.9), (23.7, 14.4), lamp='lamp_streets')
    put('drum_kit', (8.8, 2.75, 0, .9, .4)); put('amp_stack', (7.4, 2.7, 8, .9, .4), (10.2, 2.7, -8, .9, .4)); put('mic_stand', (8.3, 3.75, 0, 1, .4), (9.6, 3.6, 0, 1, .4)); put('speaker_tower', (6.35, 3.7, 10, .85, .4), (11.25, 3.7, -10, .85, .4))
    put('palm_beach_s', (27.2, 17.9, 260), (2.7, 10.4, 20), (2.8, 18.4, 100, .97), (12.4, -2.2, 80), (18.6, -2.0, 290), (28.6, 26.3, 10)); put('palm_out_s', (1.5, 25.5, 60), model='palm_beach_s', fine=1); put('palm_beach_m', (6.5, 15.2, 200), (27.2, 5.2, 180), (25.6, 13.4, 30), (3.4, 23, 60)); put('palm_out_m', (9.5, -2.2, 20), (21.4, -1.6, 140), (-1.6, 6, 40), (31.6, 8, 160), model='palm_beach_m', fine=1); put('palm_beach_l', (18.05, 22.3, 150), (7.6, -1.4, 200)); put('palm_out_l', (2.2, -1.9, 0), (27.6, -1.6, 30), (-1.7, 20.5, 200), model='palm_beach_l', fine=1)
    # green: behind the walls, in the beds and the bowls
    put('hedge_high', *[(x, -.35 - .2 * (i % 2), 0, .68) for i, x in enumerate(np.arange(8.9, 13.4, 2.7))], *[(x, -.35 - .2 * (i % 2), 0, .68) for i, x in enumerate(np.arange(19.4, 24.4, 2.4))], model='hedge_tall', cut=0, mirror=0)
    # on the edge of the land, so that nothing bare lies between the garden wall and the town: hedges as high as a man, on phones too
    put('hedge_far', *[(x, -2.45 - .12 * (i % 2), 180 * (i % 2), 1.05 + .06 * (i % 3)) for i, x in enumerate((.2, 4.9, 9.6, 11.4, 19.6, 21.6, 26.3, 30.6))], *[(x, z, 90 + 180 * (i % 2), (1.05 if x < 0 else 1.2) + .06 * (i % 3)) for x in (-1.75, 31.75) for i, z in enumerate((.6, 5.4, 10.2, 12.0 if x > 0 else 11.4, 19.2 if x > 0 else 20.0, 23.9, 28.6))], model='hedge_tall', cut=0, mirror=0); put('hedge_way', (30.3, 13.35, 0, .6), (30.3, 17.65, 180, .6), model='hedge_tall', cut=0, mirror=0)
    g = np.random.default_rng(6); bed = {'shrub_round': [], 'bougainvillea': [], 'agave': [], 'grass_tuft': [], 'yucca': [], 'hedge_low': []}; names = ['shrub_round', 'hedge_low', 'bougainvillea', 'shrub_round', 'grass_tuft', 'shrub_round', 'yucca', 'hedge_low', 'shrub_round', 'grass_tuft', 'shrub_round', 'agave']; i = 0
    for x in (1.42, 28.6):
        for z in [*np.arange(1.6, 12.6, 1.15), *np.arange(18.6, 27.8, 1.15)]: n = names[i % 12]; i += 1; bed[n].append((x + g.normal() * .05, z + g.normal() * .1, 90 if n == 'hedge_low' else g.uniform(0, 360), g.uniform(.75, .95) * (.8 if n == 'bougainvillea' else 1), .25))
    for x0, x1 in ((2.6, 13.2), (17.8, 27.6)): [bed['hedge_low' if j % 3 else 'grass_tuft'].append((x, 28.6, 0, .9, .25)) for j, x in enumerate(np.arange(x0, x1, 1.05))]
    bed['agave'] += [(2.9, 19.1, 0, .8, .2), (26.9, 4.2, 40, .8, .2)]; bed['grass_tuft'] += [(2.8, 20.3, 0, 1, .2), (3.7, 26.8, 0, 1, .2), (27.5, 4.8, 9, 1, .2), (13.2, 27.2, 0, .9, .2)]; bed['bougainvillea'] += [(2.8, 26.8, 0, .75, .2), (12.2, 27.2, 0, .6, .2)]
    for i, (x, y, z, r) in enumerate(R.bowls): bed[('yucca', 'agave', 'bougainvillea')[i % 3]].append((x, z, 50 * i, r * 1.7, y - .02)); i % 2 or bed['grass_tuft'].append((x + .2, z + .2, 90 * i, r * 1.5, y - .02))
    bed['bougainvillea'].append((R.ledges[0][0], R.ledges[0][2], 40, .5, R.ledges[0][1] - .05)); bed['agave'].append((R.ledges[1][0], R.ledges[1][2], 10, .6, R.ledges[1][1] - .05)); bed['yucca'].append((R.ledges[2][0], R.ledges[2][2], 70, .6, R.ledges[2][1] - .05)); bed['grass_tuft'].append((R.ledges[3][0], R.ledges[3][2], 0, 1.1, R.ledges[3][1] - .05)); bed['shrub_round'] += [(13.45, -1.68, 0, .75, .30), (17.55, -1.68, 60, .75, .30)]
    # what gives way before the lens leaves daylight on the sand, not the black of its foot
    R.under = [(x - a, z - b, x + a, z + b) for x, z, a, b in ((22.9, 16.6, 1.05, 1.05), (26.6, 12.1, 1.15, 1.35), (23.45, 12.95, 1.35, 1.1), (20.35, 16.9, .95, .9), (2.8, 4.4, .6, 1.1), (6.5, 17.9, .35, .35), (23.7, 14.4, .35, .35), (7.4, 15.1, .5, .3), (3, 12.7, .5, .3), (22.2, 14.9, .5, .3), (25.9, 27, 1.1, .6), (18.95, 23.1, .3, .3))] + [(x - .3, z - .3, x + .3, z + .3) for x, z in ((6.9, 16.6), (24.9, 6.2), (26, 24.7), (3.4, 13.1), (24.8, 11.4))] + [(x - .32, z - .32, x + .32, z + .32) for x, z in ((8.2, 17.6), (10.7, 17.6), (13.4, 17.4), (19, 17.75), (21.8, 17.8), (24.15, 17.4), (22.5, 6.3), (22.6, 11.2), (22.9, 27.4), (4.3, 24.3), (11, 24.3), (6.5, 15.2), (25.6, 13.4), (18.05, 22.3), (3.4, 23))]
    for n, q in bed.items(): put(n, *q, cut=0, **({'fine': 1} if n in ('grass_tuft', 'yucca') else {}))


def lamps(R):
    for x, z in ((5.4, 2.6), (12.2, 2.6)):
        for i in (-1, 0, 1): R.lamp('spot', 'lamp_floods', at=(x + i * .45, 5.1, z), to=(i * .35 + (15 - x) * .06, -.62, 1), power=34, angle=62, blend=.7, radius=.08, color=(1, .90, .76))
    for x, z in ((6.5, 18), (23.7, 14.5)): R.lamp('spot', 'lamp_streets', at=(x, 4.1, z), to=(0, -1, .25), power=30, angle=125, blend=.8, radius=.12, color=WARM); R.lamp('spot', 'lamp_streets', at=(x, 4.1, z), to=(0, -1, -.4), power=20, angle=110, blend=.8, radius=.12, color=WARM)
    for x, z in ((6.5, 15.2), (25.6, 13.4), (18.05, 22.3), (27.2, 5.2), (3.4, 23), (27.2, 17.9), (2.8, 18.4), (2.7, 10.4)): R.lamp('spot', 'lamp_floods', at=(x + .35, .12, z + .45), to=(-.03, 1, -.05), power=9, angle=46, blend=.9, radius=.05, color=HOT)
    for x in (13.8, 17.2): R.lamp('point', 'lamp_streets', at=(x, 1.8, 2.15), power=1.6, radius=.08, color=WARM)
    for z in (13.9, 17.1): R.lamp('point', 'lamp_streets', at=(27.85, 1.8, z), power=1.6, radius=.08, color=WARM)
    R.lamp('area', 'lamp_windows', at=(26.4, 2.25, 8.4), to=(0, -1, 0), power=5, size=(.6, 2.4), color=WARM)
    for z in (7.2, 9.6): R.lamp('point', 'lamp_windows', at=(25.65, 1.75, z), power=.9, radius=.05, color=WARM)
    for i in range(4): R.lamp('point', 'lamp_windows', at=(26.2, 1.72, 22.4 + (i - 1.5) * 1.5 + .55), power=.9, radius=.05, color=WARM)
