"""The inside of the black pyramid in cubes: storeys of galleries that lean inwards one over the other under soffits of stars, gilt ribs in the corners, the great beam falling through the tip onto the crossing; below it a temple: a gate between two seated kings, lotus columns, basins with a barge, a bar round an obelisk, a tomb, a bazaar."""
import math, os, sys
import numpy as np
from shapes import quad, at, letters, floor
from classic import lin
import masonry
from cubes_boulevard import *
from cubes_nile import *

X0, X1, Z0, Z1 = 3, 27, 3, 27; Y0 = 4.3; STOREY, LEAN, N = 1.2, 1.0, 5; TOP = Y0 + N * STOREY; WARM = (1, .74, .42); GLOW = (1, .80, .50); SUN = (1, .84, .58)
A = [.35 + LEAN * i for i in range(N)]; COLUMNS = [(9.7, 10.55), (20.3, 10.55), (4.2, 10.8), (25.8, 11.6)]


def build(R):
    R.volume = (3.6, 3.6, 26.4, 26.6, 2.05, [.4, 1.4, 3.0, 5.4]); R.world = None; R.cubes = True; R.even = True; R.cell = 60
    R.layers = {'always': dict(spp=24, gain=.80), 'lamp_noon': dict(spp=20, gain=.9, less=2, share=[[-2, 0], [6, .55], [16, 1], [34, 1.1]]), 'lamp_gold': dict(spp=20, gain=.9, less=2, share=[[-6, 0], [-1, .9], [4, 1], [10, .5], [16, 0]]), 'lamp_beam': dict(spp=20, less=2, share=[[-8, 1], [-1, .6], [5, .15], [9, 0]])}; R.look = 'always+lamp_noon'
    R.extra['materials'] = INKS; R.extra['grade'] = {'contrast': 1.28, 'sat': 1.08, 'bloom': .12}; R.extra['deep'] = [.5, 2.0]; R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}; R.extra['city'] = dict(place='strip_luxor', bearing=0)
    box_ = ((X0, 0, Z0), (X1, 8, Z1)); R.probes = [((15, 2.3, 19), *box_), ((15, 2.3, 9), *box_), ((7, 2.3, 14.5), *box_), ((23, 2.3, 14.5), *box_)]
    R.camera = dict(roof=Y0 - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['strip_luxor', 'sky_bridge']; R.seats = []; R.keep = []
    R.views = dict(game=((15, 2.9, 23), (15, 2.6, 13), 46), south=((15, 2.9, 33.4), (15, 2.0, 24), 46), kings=((15, 2.0, 11.6), (15, 2.6, 3), 56), west=((12, 2.9, 24), (5.5, 1.8, 14), 46), barge=((11, 2.7, 25), (8, .9, 18.5), 46), bar=((9.5, 2.6, 14), (7, 1.4, 6), 50), east=((20, 2.9, 24), (24.5, 1.8, 14), 46), tomb=((22, 2.6, 13), (24.2, 1.4, 4.6), 50), stall=((22, 2.7, 31), (22, 1.4, 22), 46), up=((15, 1.7, 22), (15, 7.4, 9), 66), plan=((15, 25, 15.1), (15, 0, 15), 60), door=((20.5, 2.4, 17.5), (27.4, 1.9, 15.5), 50))
    R.coarse = dict(least={'storeys': 2, **{f'storey{i}': 2 for i in range(N)}}); H = R.hall = masonry.Hall((1.6, -.5, .2), (29.6, TOP + .3, 27.6)); H.seeds = [(15, 2, 22.4)]; T = nile(H, looks(H)); H.fields[''] = {'cut': 0}
    T.stars = H.look([0x10286e, 0x142f7e], speck([2, 1], 101, 6), rough=.7, vary=.05); T.stars1 = H.look([0x10286e], rough=.7, vary=.05); T.star_lit = H.look([0xffdf98], rough=.4, glow=1.6, vary=0); T.wall = H.look([0xe6cd9a, 0xdfc48e, 0xecd6a8], speck([3, 2, 1], 102, 9), rough=.7, vary=.05); T.gilt_even = H.look([0xe0a23a, 0xd8982f], rough=.35, metal=.6, vary=.05); T.room_warm = H.look([0xffcf8a, 0xffc277, 0xffdba4], speck([3, 2, 1], 103), rough=.6, glow=2.1, vary=.05); T.skypane = H.look([0xcfe4ff], rough=.4, glow=2.6, vary=0)
    shell(R, H, T); storeys(R, H, T); ground(R, H, T); below(R, H, T); gates(R, H, T); bar(R, H, T); small(R, H, T); lights(R); plants(R); beams(R)
    lean(R)


def shell(R, H, T):
    H.box(1.8, 0, 2.2, 28.2, TOP + .2, 27.1, T.wall); H.box(X0, 0, Z0, X1, Y0, Z1, None); H.box(X0, 0, Z1, X1, Y0 + .1, Z1 + .1, T.wall)


def inner(i, out=0): a = A[i] - out; return (X0 + a, Z0 + a, X1 - a, Z1)


def lotusborder(n, h=14):
    """blossoms and buds on bowed stems, the oldest border there is -> 1 petals, 2 their middle, 3 stems and buds"""
    p = 20; X, Y = np.meshgrid(np.arange(n) + .5, np.arange(h) + .5, indexing='ij'); u = np.mod(X, p); M = np.zeros((n, h), int); c = np.abs(u - p * .25); an = np.arctan2(u - p * .25, Y - 3.0); r = np.hypot(u - p * .25, Y - 3.0); M[(r < h - 4.5) & (np.abs(an) < 1.02) & (Y > 3) & (np.abs(np.mod(an * 2.45 + .5, 1) - .5) < .40 - .30 * r / h + .12)] = 1; M[(r < h * .38) & (np.abs(an) < .9) & (Y > 3)] = 2; d = np.abs(u - p * .75); M[(d < 2.4 * (1 - np.abs(Y - 7.2) / 4.2))] = 3; s = np.abs(np.hypot((np.mod(X, p / 2) - p / 4) / (p / 4), (Y - 4.6) / 3.6) - 1) < .24; M[s & (Y < 3.6)] = 3; return M


def storeys(R, H, T):
    """the leaning galleries: each a slab with a border of lotus, a rail, behind it doors of rooms; each overhangs the one below"""
    G = T.ink_gold1
    with H.group('storeys', cut=0):
        for i in range(N):
            y = Y0 + STOREY * i; q = inner(i); H.box(q[0], y, q[1], q[2], y + STOREY, q[3], None)
        g = np.random.default_rng(5)
        for i in range(N):
            with H.group(f'storey{i}', cut=0):
                y = Y0 + STOREY * i; q = inner(i); lo = inner(i - 1) if i else (X0, Z0, X1, Z1)
                # the soffit with its stars
                H.box(lo[0], y, lo[1], lo[2], y + .025, lo[3], T.stars1, 'full')
                for _ in range(int(46 + 20 * (N - i))):
                    s = g.integers(3); d = (LEAN if i else A[0]) * g.uniform(.15, .85); t = g.uniform(0, 1); x, z = ((lo[0] + d, lo[1] + t * (lo[3] - lo[1])), (lo[0] + t * (lo[2] - lo[0]), lo[1] + d), (lo[2] - d, lo[1] + t * (lo[3] - lo[1])))[s]; e = .025 if g.random() < .7 else .05; H.box(x - e, y, z - .025, x + e, y + .025, z + .025, T.star_lit if g.random() < .5 else G, 'full')
                if i == 0: north = [q[0], Z0, q[2]]
                # the recess behind the rail, the doors in its wall
                o = inner(i, .9); H.box(o[0], y + .15, o[1], o[2], y + STOREY, q[3], None); W = H.walls(o, y + .15)
                for k in 'nwe':
                    w, L = W[k]; n = q_(L); w.cells(0, 0, -1, n, 5, 0, T.foot1, 'full'); m = max(3, int(round(L / 1.6))); w.cells(0, 36, -1, n, 38, 0, G, 'full')
                    for j in range(m):
                        c = int(round(n * (j + .5) / m)); lit = g.random(); w.cells(c - 13, 0, 0, c + 13, 36, 2, T.limestone1); w.cells(c - 10, 0, 0, c + 10, 33, 2, None); w.cells(c - 10, 0, -2, c + 10, 33, 0, None); w.cells(c - 10, 0, -3, c + 10, 33, -2, (T.lapis1, T.rust_pave1, T.turq1)[(i + j) % 3] if lit < .45 else T.room_warm, None); lit < .45 and (w.frame(c - 8, 3, c - 1, 30, 1, 1, G, -2), w.frame(c + 1, 3, c + 8, 30, 1, 1, G, -2)); lit >= .45 and w.cells(c - 1, 0, -2, c + 1, 33, -1, T.foot1)
                        if j < m - 1: d = int(round(n * (j + 1) / m)); w.cells(d - 4, 0, 0, d + 4, 42, 3, T.limestone1); w.cells(d - 4, 33, 3, d + 4, 36, 4, T.ink_blue1); w.cells(d - 5, 38, 0, d + 5, 42, 5, T.limestone1)
                # the front: a border between gilt lines, a rail of papyrus stems
                F = H.walls(q, y)
                with H.group(f'frieze{i}', cut=0, dear=3.2 - .3 * i):
                  for k in 'nwe':
                    w, L = F[k]; n = q_(L); w.cells(0, 0, -4, n, 20, 0, T.lapis1); w.cells(0, 0, 0, n, 1, 1, T.gilt_even); w.cells(0, 19, 0, n, 20, 1, T.gilt_even); M = lotusborder(n); masked(w, M == 1, 0, 3, -1, 0, T.papyrus1); masked(w, M == 2, 0, 3, -1, 0, T.rust_pave1); masked(w, M == 3, 0, 3, -1, 0, T.turq1 if i % 2 else G); w.cells(0, 27, -3, n, 29, 0, G)
                    for u in range(6, n, 12): w.cells(u, 20, -2, u + 2, 27, 0, T.limestone1)
                # gilt ribs climb the two corners
                for x, s in ((q[0], 1), (q[2], -1)): a, b = sorted((x, x + s * .20)); H.box(a - .15, y, q[1] - .15, b + .15, y + STOREY, q[1] + .20, G); a2, b2 = sorted((x - s * .05, x + s * .10)); H.box(a2, y + .05, q[1] + .20, b2, y + STOREY - .05, q[1] + .225, T.star_lit)
        # the tip: a sky of stars with a square of glass
        q = inner(N - 1); H.box(q[0], TOP, q[1], q[2], TOP + .1, q[3], T.stars1); [H.box(x, TOP, z, x + .05, TOP + .025, z + .05, T.star_lit) for x, z in zip(g.uniform(q[0] + .2, q[2] - .2, 160), g.uniform(q[1] + .2, q[3] - 1, 160))]; H.box(12.2, TOP - .15, 12.2, 17.8, TOP, 17.8, G); H.box(12.4, TOP - .15, 12.4, 17.6, TOP, 17.6, None); H.box(12.4, TOP - .025, 12.4, 17.6, TOP + .05, 17.6, None)
    with H.group('tip', lamp='lamp_noon', light=0, cut=0, mirror=0): H.box(12.4, TOP, 12.4, 17.6, TOP + .05, 17.6, T.skypane)
    with H.group('storeys', cut=0):
        for u in np.arange(12.4, 17.7, 1.3): H.box(u - .05, TOP - .10, 12.4, u + .05, TOP, 17.6, G); H.box(12.4, TOP - .10, u - .05, 17.6, TOP, u + .05, G)
        H.box(12.3, TOP + .05, 12.3, 17.7, TOP + .1, 17.7, T.foot1)


def ground(R, H, T):
    H.box(X0 - .1, -.5, Z0 - 2.4, X1 + 2.2, 0, Z1 + .3, None); G = Ground(H, (2.0, .6, 29.2, 27.3), TONES + FLOOR); on = G.on; X, Z = G.X, G.Z; G.slabs(on(-BIG, -BIG, BIG, BIG), 'lime_pave', 24, 'lime_pave2', 'rust_pave', (0, 0))
    # the great square round the basins, its border of waves
    q = (8, 8, 22, 22); m = on(*q); G.slabs(m, 'granite', 20, 'granite2', 'ochre_pave', (0, 0)); e = np.minimum.reduce([X - 8, 22 - X, Z - 8, 22 - Z]); G.paint(m & (e < .75), 'lapis'); G.paint(m & (e < .08), 'ochre_pave'); G.paint(m & (e > .67) & (e < .75), 'ochre_pave'); t = np.where(np.minimum(X - 8, 22 - X) < np.minimum(Z - 8, 22 - Z), Z, X); s = np.abs(np.mod(t, .5) - .25) + np.abs(e - .375); G.paint(m & (s < .24), 'ochre_pave'); G.paint(m & (s < .13), 'turq')
    for a in ((10, 10, 14, 11), (16, 10, 20, 11), (10, 16, 14, 17), (13, 17, 14, 20), (16, 19, 20, 20)): dunes(G, on(*a))
    for c in ((3.0, 3.0, 12, 10), (18, 3.0, 27, 8)): m = on(c[0] + .5, c[1] + .5, c[2] - .5, c[3] - .5) & ~on(*q); e = np.minimum.reduce([X - c[0] - .5, c[2] - .5 - X, Z - c[1] - .5, c[3] - .5 - Z]); G.paint(m & (e < .30), 'rust_pave'); G.paint(m & (e > .06) & (e < .24) & (np.mod(X + Z, .3) < .15), 'ochre_pave')
    # two ways that cross under the beam
    procession(G, (13.5, .6, 16.5, 27.3), 15); c = on(3.0, 13.5, 13.5, 16.5) | on(16.5, 13.5, 29.2, 16.5); G.slabs(c, 'granite', 16, 'granite2', 'granite2', (0, 0)); e = np.minimum(Z - 13.5, 16.5 - Z); G.paint(c & (e < .10), 'ochre_pave'); b = c & (e > .20) & (e < .75); G.paint(b, 'lapis'); s = np.abs(np.mod(X, .5) - .25) + np.abs(e - .475); G.paint(b & (s < .25), 'ochre_pave'); G.paint(b & (s < .12), 'rust_pave'); t = np.mod(X, 2.4) - 1.2; w = np.abs(Z - 15) + np.abs(t); G.paint(c & (w < .72), 'ochre_pave'); G.paint(c & (w < .64), 'lime_pave'); G.paint(c & (np.hypot(t, Z - 15) < .25), 'rust_pave')
    d = np.hypot(X - 15, Z - 15); an = np.degrees(np.arctan2(X - 15, 15 - Z)) % 360
    for r, k in ((2.05, 'ochre_pave'), (1.97, 'granite'), (1.55, 'ochre_pave'), (1.48, 'lapis')): G.paint(d < r, k)
    ray = np.abs(np.mod(an, 22.5) - 11.25) / 11.25; G.paint((d < 1.44) & (ray > d / 1.44), 'ochre_pave'); G.paint((d < 1.0) & (ray > .25 + d / 1.0 * .8), 'lime_pave'); G.paint(d < .52, 'ochre_pave'); G.paint(d < .45, 'rust_pave')
    # the house of the sun, south
    d = np.hypot(X - 15, Z - 23.6); an = np.degrees(np.arctan2(X - 15, 23.6 - Z)) % 360
    for r, k in ((2.0, 'ochre_pave'), (1.93, 'granite'), (1.50, 'ochre_pave'), (1.43, 'lapis')): G.paint(d < r, k)
    ray = np.abs(np.mod(an, 30) - 15) / 15; G.paint((d < 1.35) & (d > .60) & (ray > .35 + .55 * (d - .6) / .75), 'ochre_pave'); G.paint((d < 1.35) & (d > 1.18) & (ray < .22), 'turq'); G.paint(d < .62, 'ochre_pave'); G.paint(d < .55, 'rust_pave'); G.paint((d < .40) & (np.hypot(X - 15, Z - 23.45) > .33), 'ochre_pave')
    # tracks of a camel, going where it should not
    for x, z, n, a in ((9.4, 22.6, 8, 8), (22.0, 25.5, 6, 6)):
        for i in range(n): u, v = x + i * .42 - .5, z + .22 * (i % 2) + .03 * a * math.sin(i); G.paint((np.hypot((X - u) / .10, (Z - v) / .08) < 1) & (np.abs(Z - v) > .02), 'lime_pave2')
    with H.group('floor', mirror=1, cut=0): G.lay(T)
    roundwords(R, 'HOUSE OF THE SUN', 15, 23.6, 1.72, .22, 0, step=11.0, top=True, mat='glow_letters'); roundwords(R, 'LAS VEGAS', 15, 23.6, 1.72, .22, 180, step=11.0, mat='glow_letters')


def below(R, H, T):
    """the walls the guest walks along: painted panels and robed figures under a flared cornice; the basins; the columns"""
    enclosure(H, T, X0, 11.95, Z0 - .3, 3.3, .6, 1, 'x', '', 's'); enclosure(H, T, 18.05, X1, Z0 - .3, 3.3, .6, 2, 'x', '', 's'); enclosure(H, T, Z0, Z1, X0 - .3, 3.3, .6, 3, 'z', '', 'e'); enclosure(H, T, Z0, 13.2, X1 + .3, 3.3, .6, 4, 'z', '', 'w'); enclosure(H, T, 17.8, Z1, X1 + .3, 3.3, .6, 5, 'z', '', 'w')
    for q in ((10.05, 11.05, 13.95, 13.95), (16.05, 11.05, 19.95, 13.95), (16.05, 16.05, 19.95, 18.95), (4.05, 17.05, 12.95, 20.95)): basin(H, T, q, .15)
    for i, (x, z) in enumerate(COLUMNS): block(H, T, (x - .5, z - .5, x + .5, z + .5), [(0, .15, .025, T.foot1), (.15, .175, .04, T.ink_gold1)]); lotus(H, T, x, z, 4.95 if i < 2 else 4.2, .36, .15, seed=i + 1)
    for s in (-1, 1): block(H, T, (15 + s * 3.8 - 1.1, 3.35, 15 + s * 3.8 + 1.1, 5.95), [(0, .15, .10, T.foot1), (.15, .40, 0, T.granite1), (.40, .425, .025, T.ink_gold1), (.425, .50, .05, T.limestone1)])
    # little ones in the water: the house in black glass, a dark obelisk
    with H.group('little', cut=0, light=1): block(H, T, (17.1, 11.6, 18.9, 13.4), [(-.35, .05, .05, T.foot1), (.05, .20, 0, T.limestone1), (.20, .225, .025, T.ink_gold1)]); pyramid(H, T, 18, 12.5, .85, 1.30, .225, cap=.08)
    x, z = 17.2, 17.0; block(H, T, (x - .26, z - .26, x + .26, z + .26), [(-.35, .15, .06, T.foot1), (.15, .275, 0, T.granite1), (.275, .30, .025, T.ink_gold1)])
    with H.group('little_obelisk', cut=1, gives=1): H.shape_(x - .25, .30, z - .25, x + .25, 1.60, z + .25, T.granite1, lambda X, Y, Z: np.maximum(np.abs(X - x), np.abs(Z - z)) < .17 - .05 * (Y - .30) / 1.3); H.shape_(x - .25, 1.60, z - .25, x + .25, 1.80, z + .25, T.ink_gold1, lambda X, Y, Z: np.maximum(np.abs(X - x), np.abs(Z - z)) < .12 * (1 - (Y - 1.60) / .20))


def gates(R, H, T):
    # to the bridge: between the kings; behind it the glazed way, blue and light
    H.box(12.2, 0, 1.0, 17.8, 5.5, 3.05, None); H.box(12.1, 0, 2.1, 17.9, 5.5, 2.2, T.wall)
    f, v0, v1, top = pylon(R, H, T, 15, 2.55, 0, gap=3.2, tower=1.35, d=1.0, h=3.75, door=2.85, k=.75, seed=3, figures=(0, 1), both=False); w = f; wings(w, T, 0, v1 + 13, 46, 6, 7); w.cells(-56, v0 + 4, -1, 56, v1 - 3, 0, T.lapis1, 'full'); w.frame(-58, v0 + 2, 58, v1 - 1, 2, 1, T.ink_gold1); words(R, 'Sky Bridge', 15, (v0 + v1) * CELL / 2 - .125, 2.55 + .5 - .15 + .004, size=.32, depth=.02, res=3, mat='glow_letters')
    H.box(13.3, 0, .5, 16.7, 2.85, 2.25, None); H.box(13.3, 0, .4, 16.7, 2.85, .5, T.limestone); [H.box(x, 0, .5, x + .1, 2.85, 2.1, T.limestone) for x in (13.2, 16.7)]; H.box(13.2, 2.75, .4, 16.8, 2.85, 2.2, T.stars1); b = H.wall(15, 0, .5, 0); b.cells(-60, 0, 0, 60, 6, 1, T.foot1); b.frame(-54, 6, 54, 104, 4, 4, T.ink_gold1); [b.cells(u - 1, 6, 1, u + 1, 104, 3, T.ink_gold1) for u in (-26, 0, 26)]; b.cells(-50, 72, 1, 50, 74, 3, T.ink_gold1)
    # to the boulevard
    f, v0, v1, top = pylon(R, H, T, 27.45, 15.5, -90, gap=2.8, tower=.95, d=1.0, h=3.75, door=2.85, k=.75, seed=5, figures=(2, 0), both=False); wings(f, T, 0, v1 + 13, 42, 6, 7); f.cells(-50, v0 + 4, -1, 50, v1 - 3, 0, T.lapis1, 'full'); f.frame(-52, v0 + 2, 52, v1 - 1, 2, 1, T.ink_gold1); words(R, 'The Strip', 27.45 - .5 + .15 - .004, (v0 + v1) * CELL / 2 - .125, 15.5, -90, .32, .02, 'glow_letters', res=3)
    H.box(26.9, 0, 14.4, 28.0, 2.85, 16.6, None); H.box(27.9, 0, 14.1, 28.6, 2.85, 16.9, None); [H.box(28.1, 0, z, 28.4, 2.85, z + .1, T.ink_gold1) for z in (14.1, 14.95, 15.9, 16.8)]; H.box(28.15, 2.3, 14.1, 28.3, 2.35, 16.9, T.ink_gold1); H.box(28.5, 0, 13.8, 28.6, 3.0, 17.2, None)
    for m, x in (('city_glass', 28.25),): R.add(m, quad((x, 0, 14.1), (x, 0, 16.9), (x, 2.85, 16.9), (x, 2.85, 14.1)), dens=0, mirror=0)
    R.add('city_glass', quad((13.4, .15, .56), (16.6, .15, .56), (16.6, 2.6, .56), (13.4, 2.6, .56)), dens=0, mirror=0); H.box(13.6, .15, .3, 16.4, 2.6, .55, None)


def bar(R, H, T):
    """a square counter round an obelisk; the keeper has the ring between"""
    x, z = 7.3, 7.4; o, i = 2.05, 1.60; G = T.ink_gold1; q = lambda e: (x - e, z - e, x + e, z + e); H.ring(q(o - .10), 0, .10, .35, T.foot1); H.ring(q(o - .05), .10, 1.0, .35, T.lapis1); H.ring(q(o), 1.0, 1.05, .50, T.foot1); H.ring(q(o + .025), 1.05, 1.10, .55, T.granite1); H.ring(q(o + .05), .98, 1.0, .3, G)
    for w, L in H.faces(q(o - .05)).values():
        n = q_(L); w.cells(0, 4, 0, n, 6, 1, G); w.cells(0, 34, 0, n, 36, 1, G); M = np.repeat(np.repeat(lotusborder(n // 2 + 1, 14), 2, 0), 2, 1)[:n]; masked(w, M == 1, 0, 6, 0, 1, T.papyrus1); masked(w, M == 2, 0, 6, 0, 1, T.rust_pave1); masked(w, M == 3, 0, 6, 0, 1, T.turq1)
    with H.group('bar_line', light=0, cut=0): H.ring(q(o - .025), .95, .975, .05, T.n_amber1)
    block(H, T, (x - .55, z - .55, x + .55, z + .55), [(0, .15, .05, T.foot1), (.15, .90, 0, T.limestone1), (.90, .925, .025, G), (.925, 1.0, .05, T.limestone1)]); t = 3.9
    H.shape_(x - .4, 1.0, z - .4, x + .4, t, z + .4, T.limestone1, lambda X, Y, Z: np.maximum(np.abs(X - x), np.abs(Z - z)) < .34 - .08 * (Y - 1) / 2.9); H.shape_(x - .4, t, z - .4, x + .4, t + .4, z + .4, G, lambda X, Y, Z: np.maximum(np.abs(X - x), np.abs(Z - z)) < .27 * (1 - (Y - t) / .4))
    # shelves with bottles on the foot of the obelisk
    for s, a in ((1, 0), (-1, 180)):
        w = H.wall(x, 1.0, z + s * .34, a); w.cells(-20, 0, 0, 20, 2, 8, G); w.cells(-20, 14, 0, 20, 16, 7, G); [w.cells(u, v, 2, u + 2, v + 8, 4, k) or w.cells(u, v + 8, 2, u + 1, v + 11, 3, k) for v in (2, 16) for u, k in zip(range(-19, 19, 4), [T.turq1, T.rust_pave1, G, T.lapis1, T.papyrus1] * 3)]
    with H.group('bar_sign', cut=0): b = H.wall(x, 2.55, z + .36, 0); b.cells(-34, 0, 0, 34, 15, 2, T.lapis1); b.frame(-36, -2, 36, 17, 2, 3, G)
    words(R, 'Obelisk Bar', x, 2.65, z + .36 + .054, size=.21, depth=.006, mat='glow_letters', res=3, side=False)


def small(R, H, T):
    # the pillar of the inclinator, with its line
    x, z = 22.6, 13.0; G = T.ink_gold1
    with H.group('incline', cut=1, gives=1): block(H, T, (x - .38, z - .14, x + .38, z + .14), [(0, .10, .06, T.foot1), (.10, 1.75, 0, T.lapis1), (1.75, 1.775, .025, G), (1.775, 1.825, .05, T.limestone1)]); f = H.wall(x, 0, z + .14, 0); f.frame(-14, 5, 14, 69, 1, 1, G); f.cells(-11, 48, -1, 11, 66, 0, T.granite1, 'full'); [f.cells(-11 + 2 * k, 14 + 2 * k, 0, -9 + 2 * k, 16 + 2 * k, 1, G) for k in range(11)]; f.cells(-3, 24, 1, 5, 32, 2, T.rust_pave1); f.frame(-3, 24, 5, 32, 1, 2, G); f.cells(-2, 40, 0, 2, 44, 2, T.star_lit)
    words(R, 'INCLINATOR', x, 1.47, z + .144, size=.105, depth=.004, mat='glow_letters', side=False, cut=0, gives='incline'); words(R, '39 DEGREES', x, 1.27, z + .144, size=.085, depth=.004, mat='glow_letters', side=False, cut=0, gives='incline')
    # beds in the south, rings of the palms
    for a, b in ((6.5, 11.5), (17.5, 22.5)): bed(H, T, (a, 25.95, b, 26.85), .40, 'limestone1')
    for x, z in ((25.6, 13.35), (4.2, 22.4), (25.8, 25.8), (4.4, 25.8)): turned(H, x, 0, z, [(0, .10, .68, T.foot1), (.10, .38, .62, T.limestone1), (.24, .28, .645, T.lapis1), (.38, .42, .68, T.limestone1), (.42, .445, .655, G), (.36, .445, .48, None), (.33, .38, .48, T.soil1)])
    # the name over the stall
    with H.group('stall_board', cut=1): H.box(21.85, 2.62, 23.2, 25.75, 3.02, 23.3, T.lapis1); w = H.wall(23.8, 2.62, 23.3, 0); w.frame(-80, -2, 80, 18, 2, 1, G); [H.box(23.8 + s * 1.9 - .03, 2.3, 23.2, 23.8 + s * 1.9 + .03, 2.62, 23.3, G) for s in (-1, 1)]
    words(R, "Mummy's Boy Gifts", 23.8, 2.73, 23.304, size=.24, depth=.012, mat='glow_letters', side=False, res=3)


def lights(R):
    L = lambda k, x, y, z, to, p, size=(1, 1), c=WARM, layer='always': R.lamp('area', layer, at=(x, y, z), to=to, power=p, size=size, color=c); S = lambda x, y, z, to, p, a=70, c=WARM, layer='always': R.lamp('spot', layer, at=(x, y, z), to=to, power=p, angle=a, blend=.9, radius=.08, color=c)
    for i in range(N):       # the rooms and rails of the storeys
        y = Y0 + STOREY * i + 1.05; q = inner(i, .45); d = q[3] - q[1]
        for x, s in ((q[0], 1), (q[2], -1)): L(0, x, y, (q[1] + q[3]) / 2, (s * .25, -1, 0), 1.5 * d, (.3, d * .9))
        L(0, 15, y, q[1], (0, -1, .25), 1.5 * (q[2] - q[0]), ((q[2] - q[0]) * .9, .3))
    # warm floods from the cornices, over the guest's shoulder as well
    for x in (7.5, 15, 22.5): L(0, x, 4.1, 26.4, (0, -.45, -1), 34, (5.5, .6), GLOW)
    for z in (7.5, 15, 22.5): L(0, 3.9, 4.1, z, (1, -.5, 0), 17, (.5, 5), WARM); L(0, 26.1, 4.1, z, (-1, -.5, 0), 17, (.5, 5), WARM)
    for x in (4.6, 7.4, 10.2, 19.8, 22.6, 25.4): S(x, .12, 3.8, (0, 1.0, -.62), 5, 100)
    for z in (5.4, 8.2, 13.6, 16.4, 21.6, 24.4): S(3.75, .12, z, (-.62, 1.0, 0), 5, 100)
    for z in (6.2, 8.8, 19.6, 22.4, 25.0): S(26.25, .12, z, (.62, 1.0, 0), 5, 100)
    for s in (-1, 1): S(15 + s * 3.8, .2, 6.9, (0, .95, -.85), 34, 62, GLOW); S(15 + s * 2.2, .2, 6.2, (s * .55, 1, -.4), 12, 70, GLOW); S(15 + s * 2.3, .1, 4.2, (0, 1, -.35), 9, 90)
    for x, z in COLUMNS: [S(x + a, .25, z + b, (-a * .28, 1, -b * .28), 6, 64) for a, b in ((.62, .62), (-.62, .62))]
    for a, b in ((1, 1), (-1, 1)): S(7.3 + a * .7, 1.15, 7.4 + b * .7, (-a * .42, 1.6, -b * .42), 9, 60, GLOW)
    for x, z, w in ((12, 12.5, 3), (18, 12.5, 3), (18, 17.5, 3), (6.6, 19, 3.6), (10.6, 19, 3.6)): L(0, x, -.05, z, (0, 1, .02), 5.5, (w, 1.8), (.20, .82, 1))
    L(0, 15, 2.6, 1.3, (0, -.3, 1), 22, (2.8, 1.0), (.72, .86, 1)); L(0, 27.9, 2.5, 15.5, (-1, -.4, 0), 9, (.4, 2.4), GLOW); L(0, 23.8, 2.2, 22.9, (0, -.8, .3), 7, (3.4, .4)); L(0, 24.2, 3.9, 6.4, (0, -1, -.7), 20, (3.0, .5), (.80, .84, 1)); S(20.6, .1, 23.2, (-.6, .5, -1), 3, 90)
    # the light through the tip: noon, gold, and the great beam by night
    for layer, c, p in (('lamp_noon', (1, .95, .86), 1500), ('lamp_gold', (1, .62, .26), 1500), ('lamp_beam', (.62, .78, 1), 1250)): R.lamp('spot', layer, at=(15, TOP - .3, 15), to=(0, -1, 0), power=p, angle=27, blend=.35, radius=.25, color=c); R.lamp('area', layer, at=(15, TOP - .2, 15), to=(0, -1, 0), power=p * .16, size=(5, 5), color=c)


def beams(R):
    W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../world/rooms'); W in sys.path or sys.path.append(W); import afterdark
    for layer, c, k in (('lamp_noon', (1, .94, .82), .09), ('lamp_gold', (1, .66, .30), .13), ('lamp_beam', (.70, .84, 1), .20)): afterdark.beam(R, (15, TOP - .1, 15), (15, .02, 15), 1.05, 1.85, c, k, 4, layer, 24)
    afterdark.air(R); [p.setdefault('model', '') for n, p in R.protos.items() if n.startswith('air')]


def plants(R):
    put = putter(R); num = np.random.default_rng(31)
    put('pharaoh_seated', (11.2, 4.65, 0, 1, .5), (18.8, 4.65, 0, 1, .5), crisp=1); put('ram_sphinx', (13.2, 9.6), (16.8, 9.6)); put('fire_bowl', (9.4, 13.0), (20.7, 13.0), (13.4, 21.6), (20.6, 19.9)); put('sarcophagus', (22.6, 4.3), (24.2, 4.3), crisp=1); put('anubis_guard', (25.9, 5.0, -30, .98)); put('mummy_figure', (25.6, 7.8, -50), crisp=1)
    put('royal_barge', (8.4, 18.9, 0, 1, -.10), crisp=1); put('croc_shades', (12, 12.6, 20, 1, -.12), (18.7, 18.1, -50, .8, -.12)); put('lotus_pads', (10.75, 11.75, 0, 1, -.06), (13.3, 13.3, 160, 1, -.06), (16.75, 11.7, -10, 1, -.06), (4.8, 17.75, 0, 1, -.06), (12.2, 17.8, 20, 1, -.06), (19.2, 16.8, 20, 1, -.06), (5.0, 20.2, 90, 1, -.06)); put('majlis', (5.7, 13.1, 0, .86), crisp=1)
    put('sofa_3', (22.8, 9)); put('sofa_2', (22.4, 18.3, 90), (25.2, 18.3, -90)); put('cocktail_table', (22.8, 10.4), (23.8, 18.3)); put('gift_stall_nile', (23.8, 22.2), crisp=1); put('board_pharaoh', (19.2, 22.2, -14), mirror=0); put('fallen_king', (7.4, 24.2, 6), crisp=1); put('signpost_camels', (12, 23.4), mirror=0); put('luggage_pile', (24.2, 16.9, -70), mirror=0); put('inclinator', (24.6, 5.45, 0, .8, 4.75), mirror=0)
    put('bar_stool', *[(x, 9.85, 180) for x in (6.3, 7.3, 8.3)], *[(9.75, z, -90) for z in (6.4, 7.6)], mirror=0)
    put('palm_date_s', (25.6, 13.35, 40, .92, .38), (4.2, 22.4, 100, .86, .38), (25.8, 25.8, 200, .82, .38), (4.4, 25.8, 10, .82, .38)); put('agave', *[(x, 26.4, 50 * i, .6, .30) for i, x in enumerate((7.1, 9.0, 10.9, 18.1, 20.0, 21.9))], mirror=0); put('cactus_barrel', *[(x, 26.4, 40 * i, .85, .30) for i, x in enumerate((8.05, 9.95, 19.05, 20.95))], mirror=0)
