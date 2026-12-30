"""Registration at Mandalay Bay in cubes: a hall two storeys high, ivory plaster, square piers with carved capitals, three trays with gold leaf and lustres, a gallery with black iron all round, a floor of marble laid as mosaic about a compass, a reef behind the desk. The plan is the walk's (../world/export-plan.mjs)."""
import math
import numpy as np
from shapes import quad, at, letters          # letters stay sharp
from classic import lin
import masonry, ornament as orn
from cubes_classic import *

H_ = 7.6; G = 4.3; X0, X1, Z0, Z1 = 2, 28, 3, 28; BACK = 2.5; WARM = (1, .955, .895); COVE = (1, .88, .72); HALL = (X0, Z0, X1, Z1)
PIL_N = (7.1, 10.05, 13.7, 17.3, 19.95, 23.1); PIL_W = (6.6, 12.7, 17.9, 21.6, 25.2); PIERS = [(x, z) for x in (8.5, 22.5) for z in (10.5, 19.5)]
TRAYS = [(9.7, 4.6, 21.3, 9.5), (9.7, 11.5, 21.3, 18.5), (9.7, 20.5, 21.3, 27.0)]; AISLE = [(x, z) for x in (3.4, 24.0) for z in (4.7, 8.2, 11.7, 15.2, 18.7, 22.2)]
N_ = [(4.6, 2.8, 2.95), (8.5, 1.7, 2.75), (15.5, 3.4, 3.0), (21.5, 1.7, 2.75), (25.5, 2.8, 2.95)]; W_ = [(15.4, 3.0, 2.95)]; E_ = [(15.4, 3.4, 3.1)]; S_ = [(15.5, 3.2, 3.4)]; SW = [(5.4, 2.6), (9.6, 2.6), (21.4, 2.6), (25.6, 2.6)]


BOARDS = {('n', 4.6): (1.8, 'Group check-in', .17), ('n', 8.5): (1.6, 'Guest elevators', .16), ('n', 15.5): (1.4, 'Casino', .19), ('n', 21.5): (1.6, 'Suite elevator', .16), ('n', 25.5): (2.2, 'Wedding party this way', .15), ('w', 15.4): (1.6, 'Self parking', .17), ('e', 15.4): (1.6, 'Guest rooms', .17), ('s', 15.5): (2.6, 'Las Vegas Boulevard', .20)}      # over the doors: width, name, size


def build(R):
    R.volume = (2.6, 3.6, 27.4, 27.6, 2.07, [.4, 1.3, 2.7, 5.0]); R.layers = {'always': dict(spp=36, share=[[-55, .68], [-22, 1], [1, .94], [14, .7], [34, .58]]), **{'day_' + h: dict(spp=16, **({'gain': g} if g != 1 else {})) for h, g in (('dawn', 1.4), ('morning', 1.6), ('noon', 2.2), ('gold', 1.6), ('dusk', 6))}}; R.world = dict(place='strip_sidewalk', bearing=302, gain=1.6, portals=[], low=dict(day_gold=(157, 10, .9))); R.cubes = True; R.coarse = dict(least=dict(gallery=2, reef=3), flat=('rugs',))
    R.look = 'always'; R.extra['grade'] = {'contrast': 1.22, 'bloom': .14}; R.extra['deep'] = [.5, 2.0]; R.white = (1.75, 1.86, 2.1); R.cell = 60; R.probes = [((15.5, 2.2, 14.5), (X0, 0, Z0), (X1, H_, Z1)), ((5.2, 2.2, 15.5), (X0, 0, Z0), (X1, H_, Z1)), ((25.4, 2.2, 15.5), (X0, 0, Z0), (X1, H_, Z1))]; R.camera = dict(roof=6.9, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .6, front=True); R.extra['city'] = dict(place='strip_sidewalk', bearing=190, behind=1); R.even = True; R.under = [(14.5, 14.5, 16.5, 16.5)]; R.signed = ['main_resort', 'strip_sidewalk', 'valet_garage', 'hotel_tower', 'guest_corridor', 'guest_room']; R.keep = []
    R.views = dict(game=((15.5, 4.6, 24.6), (15.5, 1.5, 15.4), 46), desk=((15.5, 2.6, 15.0), (15.5, 2.6, 5), 50), west=((13.5, 3.2, 20), (3, 2.8, 13), 52), east=((17.5, 3.2, 20), (28, 2.8, 13), 52), up=((15.5, 1.7, 20), (14.5, 7.5, 9), 60), south=((15.5, 2.0, 10), (15.5, 3.4, 28), 60), pier=((11.6, 3.0, 13.6), (8.6, 4.6, 10.5), 45), floor=((15.5, 6.2, 22), (15.5, 0, 15.5), 50), rail=((9, 4.6, 9), (4, 4.6, 5), 40), door=((7, 1.8, 8.4), (7, 2.4, 3), 62), pond=((24.4, 2.4, 27.2), (25.7, .3, 24.4), 50), front=((15.5, 1.7, 21), (15.5, 3, 28), 62), lift=((23, 2, 15.4), (30, 1.7, 15.4), 50))
    H = R.hall = masonry.Hall((-.8, -.2, -2.6), (32, 8.8, 28.5)); H.seeds = [(15.5, 2, 12)]; T = calm(H, looks(H))
    shell(R, H, T); ceiling(R, H, T); ground(R, H, T)
    for x, z in PIERS:
        with H.group(f'pier{x:.0f}{z:.0f}', cut=1, gives=1): pier(H, T, x, z, 1.0, H_, 5.3)
        for s in (-1, 1): R.lamp('area', at=(x + s * .74, 4.55, z), to=(-s * .12, 1, 0), power=.8, size=(.9, .05), color=COVE); R.lamp('area', at=(x, 4.55, z + s * .74), to=(0, 1, -s * .12), power=.8, size=(.9, .05), color=COVE)
    with H.group('desk', cut=1): reception(R, H, T)
    with H.group('reef', cut=0, dear=5): reef(R, H, T)
    with H.group('pond'): pond(R, H, T, 25.6, 24.6, 1.2)
    furnish(R)


def calm(H, T):
    """the lobby's own stuffs: three clean tones of plaster (light, middle, shade) that hardly differ from cube to cube, gilt lines that stay whole, crystal that sparkles here and there and does not burn"""
    pl = dict(rough=.62, vary=.02); one = lambda name, tones, field=None, **k: (setattr(T, name, H.look(tones, field, **k)), setattr(T, name + '1', H.look(tones, field, **{**k, 'grain': 1})))
    for name, c in (('white', 0xf8f3e8), ('ivory', 0xefe7d6), ('cream', 0xf1e9d9), ('rose', 0xefe4d0), ('honey', 0xe4d3b0), ('sand', 0xd9c49a)): one(name, [c], **pl)
    one('column', [0xf5efe2, 0xf0e8d9], masonry.veins(90, 0, 21, 2), rough=.26, vary=.02, tilt=.08); one('pool', [0x174f55, 0x1c5a5e, 0x23686a], masonry.speck([2, 2, 1], 61, 3), rough=.5, vary=.05); one('plain_black', [0x201f22], rough=.10, vary=.06, tilt=.12)
    T.line1 = H.look([0xf0bd62], rough=.27, metal=1, vary=.04, tilt=.45, grain=1, wins=1); T.tips = False
    T.crystal = H.look([0xfff6e4, 0xf3dcb0, 0xffffff, 0xc79a5c], lambda i, j, k: np.searchsorted([.40, .72, .86], masonry.dice(i, 0 * j, k, 41)), grain=1, rough=.12, glow=.55, vary=.16, tilt=.8, coat=1); T.spark = H.look([0xfff4dc], grain=1, rough=.12, glow=4.5, vary=.1); one('milk', [0xfff0d6], rough=.4, glow=1.5, vary=.03); return T


def panes(R, w, qs, d, mat='glass'):
    """glass in a wall's own metres"""
    o = (w.o + w.h.lo) * masonry.CELL; p = lambda u, v: o + w.U * u + w.N * d + np.array([0, v, 0]); [R.add(mat, quad(p(a, b), p(c, b), p(c, e), p(a, e)), dens=0) for a, b, c, e in qs]


def words(R, t, x, y, z, r=0, size=.2, depth=.018, mat='bronze', rim=0.): R.add(mat, at(at(letters(t, size, depth, 'marc', bevel=rim, res=1 if size < .2 else 2), 0, 0, .004), x, y, z, r), dens=0)


# ── walls, openings, gallery ──
def shell(R, H, T):
    H.carve((X0, 0, Z0), (X1, H_, Z1), T.ivory); H.carve((X0 - BACK, G, Z0 - BACK), (X1 + BACK, H_, Z1), T.rose, floor=T.carpet_dark); W = H.walls(HALL); W['s'][0]; H.box(X0 - .1, 0, Z1, X1 + .1, H_, Z1 + .1, T.ivory)
    H.box(X0 - .35, H_ - .6, Z0 - .35, X0, H_, Z1, T.ivory); H.box(X1, H_ - .6, Z0 - .35, X1 + .35, H_, Z1, T.ivory); H.box(X0, H_ - .6, Z0 - .35, X1, H_, Z0, T.ivory)
    un = lambda x: x - X0; uw = lambda z: Z1 - z; ue = lambda z: z - Z0; us = lambda x: X1 - x
    for s, u, op, pil in (('n', un, N_, PIL_N), ('w', uw, W_, PIL_W), ('e', ue, E_, PIL_W), ('s', us, S_, ())):
        w, L = W[s]; cuts = sorted([(u(c) - a / 2 - .225, u(c) + a / 2 + .225) for c, a, h in op] + [(u(p) - .525, u(p) + .525) for p in pil] + ([(u(p) - .525, u(p) + .525) for p in (3.45, 7.5, 11.55, 19.45, 23.5, 27.55)] if s == 's' else [])); a = 0
        for b0, b1 in cuts + [(L, L)]:
            if s != 's': dado(H, T, w, a + .05, b0 - .05, 3.45)
            else: dado(H, T, w, a + .05, b0 - .05, 3.45, tall=False)
            a = max(a, b1)
        for c, a_, h in op: opening(H, T, w, u(c) - a_ / 2, u(c) + a_ / 2, h, board=BOARDS[s, c][0])
    # behind the openings
    n, w_, e_, s_ = (W[k][0] for k in 'nwes'); light = lambda x, z, w, d, h, r, casino=False: R.lamp('area', at=(x + math.sin(math.radians(r)) * -d * .5, h - .05, z + math.cos(math.radians(r)) * -d * .5), power=4.5 if casino else 3.2, size=(w * .5, .4), color=(1, .74, .46) if casino else (1, .84, .66))
    for x in (4.6, 25.5): vestibule(H, T, x, Z0 - .3, 0, 3.4, 2.2, 3.1, T.cream_stone); light(x, Z0 - .3, 3.4, 2.2, 3.1, 0); panes(R, n, *doorleaves(H, T, n, un(x), 2.8, 2.95))
    vestibule(H, T, 15.5, Z0 - .3, 0, 4.4, 4.8, 3.2, T.black, (T.carpet_red1, T.black1, T.gold1, T.pale1, T.goldstone1, T.carpet_red1, T.brown1)); light(15.5, Z0 - .3, 4.4, 4.8, 3.2, 0, True)
    for x in (8.5, 21.5): liftdoors(H, T, n, un(x), 1.7, 2.75)
    vestibule(H, T, X0 - .3, 15.4, 90, 3.6, .5, 3.1, T.cream_stone); light(X0 - .3, 15.4, 3.6, .4, 3.1, 90); panes(R, w_, *doorleaves(H, T, w_, uw(15.4), 3.0, 2.95))
    x = X1 + .3; vestibule(H, T, x, 15.4, -90, 5.6, 3.2, 3.3, T.cream_stone); back = H.wall(x + 3.2, 0, 15.4, -90)
    for i, u in enumerate((-1.6, 0, 1.6)): back.box(u - .7, 0, 0, u + .7, 2.55, .1, None); H.now = ''; back.box(u - .65, 0, -.15, u + .65, 2.5, .1, None); liftdoors(H, T, back, u, 1.3, 2.5, -4); surround(H, T, back, u, 1.3, 2.5)
    R.lamp('area', at=(x + 1.6, 3.24, 15.4), power=5.5, size=(.5, 3.4), color=(1, .82, .62))
    panes(R, s_, *doorleaves(H, T, s_, us(15.5), 3.2, 3.4, transom=.8), mat='city_glass'); R.world['portals'] += [((15.5, 1.7, Z1 + .3), (0, 0, -1), 3.2, 3.4)]
    for x, w in SW: opening(H, T, s_, us(x) - w / 2, us(x) + w / 2, 6.1, .3, .9, sill=True); panes(R, s_, *window(H, T, s_, us(x), w, .9, 5.2), mat='city_glass'); R.world['portals'].append(((x, 3.5, Z1 + .3), (0, 0, -1), w, 5.2))
    # the names on the boards over the doors: sharp, not of cubes
    for (side, c), (_, t, k) in BOARDS.items():
        h = next(h for u, _, h in dict(n=N_, w=W_, e=E_, s=S_)[side] if u == c) + .35 - k * .28; d = .053;      # letters stand on their line
        words(R, t, *dict(n=(c, h, Z0 + d, 0), w=(X0 + d, h, c, 90), e=(X1 - d, h, c, -90), s=(c, h, Z1 - d, 180))[side], size=k * .86, depth=.012, mat='brass')
    for x in PIL_N: pilaster(H, T, x, Z0, 0, y1=3.65)
    for z in PIL_W: pilaster(H, T, X0, z, 90, y1=3.65); pilaster(H, T, X1, z, -90, y1=3.65)
    for x in (3.45, 7.5, 11.55, 19.45, 23.5, 27.55): pilaster(H, T, x, Z1, 180, y1=H_ - .55, scale=.95); H.blunt(x - .9, 6.05, Z1 - .9, x + .9, H_ - .55, Z1 - .05)
    for a, b in ((12.4, 13.35), (17.65, 18.6)): s_.panel(q_(us(b)), 49, q_(us(a)), 236, [(1, 1, T.white1), (1, 2, T.white1), (1, 1, T.line1), (2, 1, T.white1), (None, 0, T.honey1)])
    s_.panel(q_(us(17.1)), 182, q_(us(13.9)), 244, [(1, 1, T.white1), (1, 2, T.white1), (1, 1, T.line1), (2, 1, T.white1), (None, 0, T.honey1)])
    # sconces
    for z in (10.2, 19.8, 23.4): sconce(H, T, w_, uw(z), 2.35); sconce(H, T, e_, ue(z), 2.35); [R.lamp('point', at=(x, 2.52, z), power=.12, radius=.06, color=COVE) for x in (X0 + .25, X1 - .25)]
    # the gallery on three sides, what stands on it and the room behind it
    with H.group('gallery'): gallery(H, T, HALL, G)
    q = (X0 - BACK, Z0 - BACK, X1 + BACK, Z1); U = H.walls(q, G)
    for s in 'nwe': dado(H, T, U[s][0], .05, U[s][1] - .05, 2.65)
    cornice(H, T, q, H_, .7, 'nwe'); cornice(H, T, HALL, H_, .92); k = .45; W = T.white1
    for x, z in [(x, Z0 - .175) for x in PIL_N] + [(x, z) for z in PIL_W for x in (X0 - .175, X1 + .175)]:
        x = round((x - k / 2) / .05) * .05 + k / 2; z = round((z - k / 2) / .05) * .05 + k / 2; c = (x - k / 2, z - k / 2, x + k / 2, z + k / 2); t = H_ - .6; b = lambda e, y0, y1, look: H.box(c[0] - e, y0, c[1] - e, c[2] + e, y1, c[3] + e, look); b(.05, G, G + .35, T.white1); b(.075, G + .35, G + .40, T.white1); b(.025, G + .4, G + .425, T.line1); b(0, G + .4, t, T.column); [w.cells(q_(L) // 2 - 3, 24, -1, q_(L) // 2 + 3, q_(t - G) - 24, 0, None) for w, L in H.faces(c, G).values()]; capital(H, T, c, t - .5, .52, rows=1)
    for x, z in [(x, Z0 - .175) for x in PIL_N] + [(x, z) for z in PIL_W for x in (X0 - .175, X1 + .175)]: H.blunt(x - .6, 6.05, z - .6, x + .6, H_ - .6, z + .6)      # their capitals are only seen from below and afar
    for i in range(9): x = X0 - .6 + 27.2 * (i + .5) / 9; R.lamp('area', at=(x, H_ - .05, Z0 - 1.4), power=1.7, size=(1.2, .5), color=COVE)
    for i in range(8): z = Z0 + 25 * (i + .5) / 8; [R.lamp('area', at=(x, H_ - .05, z), power=1.7, size=(.5, 1.2), color=COVE) for x in (X0 - 1.4, X1 + 1.4)]
    down = lambda x, y, z, p, a: (lamp(H, T, x, y, z), R.lamp('spot', at=(x, y - .04, z), power=p, angle=a, blend=.75, radius=.05, color=WARM)); y = G - .65
    for z in np.arange(4.6, 27.5, 2.1): down(X0 + .5, y, z, 2.6, 66); down(X1 - .5, y, z, 2.6, 66)
    for x in np.arange(3.5, 28, 1.93): down(x, y, Z0 + .5, 2.6, 66)


# ── ceiling ──
def ceiling(R, H, T):
    with H.group('ceiling', cut=0):
        H.box(X0 - .1, H_, Z0 - .1, X1 + .1, H_ + .1, Z1 + .1, T.cream)
        for x, z in AISLE: x = round(x / .05) * .05; coffer(H, T, (x, z, x + 2.6, z + 2.5), H_); R.lamp('spot', at=(x + 1.3, H_ + .06, z + 1.25), power=34, angle=46, blend=.75, radius=.05, color=WARM)
    for i, t in enumerate(TRAYS):
        with H.group('ceiling', cut=0): f, (a, b) = tray(H, T, t, H_)
        x0, z0, x1, z1, y = f; cz = round((z0 + z1) / 2 / .05) * .05
        for s in (-1, 1):
            x = 15.5 + s * 2.35
            with H.group('ceiling', cut=0): [H.ring((x - r, cz - r, x + r, cz + r), y - v * .025, y, w, k) for r, w, v, k in ((1.45, .05, 1, T.white1), (1.40, .075, 2, T.white1), (1.325, .025, 1, T.line1), (1.2, .05, 1, T.white1))]
            with H.group(f'lustre{i}{"we"[s > 0]}', light=0, hide='y>6.9', cut=0, mirror=1): lustre(H, T, x, y, cz)
            R.lamp('area', at=(x, y - 1.12, cz), power=18, size=(1.5, 1.5), color=WARM); [(R.lamp('area', at=(x + e * .98, y - .6, cz), to=(e, .5, 0), power=2.4, size=(1.6, .5), color=COVE), R.lamp('area', at=(x, y - .6, cz + e * .98), to=(0, .5, e), power=2.4, size=(1.6, .5), color=COVE)) for e in (-1, 1)]
        x0, z0, x1, z1 = t
        for p, to, L in (((15.5, z0 + a), (0, .75, .35), x1 - x0 - 1), ((15.5, z1 - a), (0, .75, -.35), x1 - x0 - 1), ((x0 + a, cz), (.35, .75, 0), z1 - z0 - 1), ((x1 - a, cz), (-.35, .75, 0), z1 - z0 - 1)): R.lamp('area', at=(p[0], H_ + b, p[1]), to=to, power=.8 * L, size=(L, .05), color=COVE)


# ── the floor: mosaic about a compass ──
def ground(R, H, T):
    n, m = int((X1 - X0) / .05), int((Z1 - Z0) / .05); i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); L = [T.cream_stone, T.pale, T.brown, T.black, T.goldstone, T.white_stone, T.green]; CREAM, PALE, BROWN, BLACK, GOLD, WHITE, GREEN = range(7); F = np.zeros((n, m), int)
    e = np.minimum(np.minimum(i, n - 1 - i), np.minimum(j, m - 1 - j)); X, Z = X0 + (i + .5) * .05, Z0 + (j + .5) * .05
    # field: slabs of 1.1 m with a dark stone where four meet
    a, b = np.mod(i - 19, 22), np.mod(j - 19, 22); d = np.minimum(a, 22 - a) + np.minimum(b, 22 - b); F[d <= 2] = BROWN
    # border at the walls: a Greek key of gold in black between a brown band and gold lines
    F[e < 17] = BROWN; F[e < 10] = BLACK; K = orn.key(1); run = np.where((j == e) | (m - 1 - j == e), i, j); sides = e == np.minimum(j, m - 1 - j); k = K[np.mod(np.where(sides, i, j) + 4, 8), np.clip(e - 1, 0, 6)] & (e >= 1) & (e < 8); F[k] = GOLD; F[e == 9] = GOLD; F[e == 16] = GOLD; F[e == 17] = BLACK
    # the inner square, its slabs set on their points
    q = (7.85, 9.85, 23.15, 20.15); ix = np.rint((np.array(q) - (X0, Z0, X0, Z0)) / .05).astype(int); f = np.minimum(np.minimum(i - ix[0], ix[2] - 1 - i), np.minimum(j - ix[1], ix[3] - 1 - j)); cx, cz = i - (ix[0] + ix[2]) / 2 + .5, j - (ix[1] + ix[3]) / 2 + .5; u, v = np.abs(cx + cz), np.abs(cx - cz); inn = f >= 0; F[inn] = np.where((u // 14 + v // 14) % 2 == 0, CREAM, PALE)[inn]; knot = (np.minimum(np.mod(u, 14), 14 - np.mod(u, 14)) <= 1) & (np.minimum(np.mod(v, 14), 14 - np.mod(v, 14)) <= 1); F[inn & knot] = GOLD
    for lo, hi, c in ((-2, 0, GOLD), (0, 6, BLACK), (6, 7, GOLD), (7, 9, BROWN)): F[(f >= lo) & (f < hi)] = c
    run = np.where(np.minimum(i - ix[0], ix[2] - 1 - i) < np.minimum(j - ix[1], ix[3] - 1 - j), np.abs(cz), np.abs(cx)); g = np.abs(np.mod(run, 12) - 6) + np.abs(f - 2.5); F[(f >= 0) & (f < 6) & (g < 2.6)] = WHITE; F[(f >= 0) & (f < 6) & (np.abs(np.mod(run + 6, 12) - 6) + np.abs(f - 2.5) < 1.6)] = GOLD
    # the way in: a runner with lozenges
    q = (13.6, 20.15, 17.4, 27.2); ix = np.rint((np.array(q) - (X0, Z0, X0, Z0)) / .05).astype(int); f = np.minimum(np.minimum(i - ix[0], ix[2] - 1 - i), np.minimum(j - ix[1], ix[3] - 1 - j)); inn = f >= 0; F[inn] = PALE; cx, cz = np.abs(i - (ix[0] + ix[2]) / 2 + .5), j - ix[1]; per = 28; w = np.abs(np.mod(cz - 14 + per / 2, per) - per / 2 + .5) * 1.25 + cx
    for r, c in ((17, BLACK), (16, BROWN), (11, GOLD), (10, WHITE), (6, GREEN), (2.5, GOLD)): F[inn & (w < r) & (cz < 5 * per)] = c
    w2 = np.abs(np.mod(cz + .5, per) - .5 + 0) * 1.25; w2 = np.minimum(np.mod(cz, per), per - 1 - np.mod(cz, per)) * 1.25 + np.abs(cx - 24); F[inn & (w2 < 6) & (cz < 5 * per)] = BROWN; F[inn & (w2 < 3) & (cz < 5 * per)] = GOLD
    for lo, hi, c in ((0, 4, BLACK), (4, 5, GOLD)): F[(f >= lo) & (f < hi)] = c
    with H.group('floor', mirror=1, cut=0):
        org = (H.c(X0, 0), H.c(-.05, 1), H.c(Z0, 2)); Fc = np.repeat(np.repeat(F, 2, 0), 2, 1); block = np.zeros((n * 2, 2, m * 2), np.uint16); flat = block.transpose(0, 2, 1)
        for t, look in enumerate(L):
            ids = look.at(*np.ix_(np.arange(0, n * 2, 2) + org[0] + int(H.lo[0]), [int(H.lo[1]) + org[1]], np.arange(0, m * 2, 2) + org[2] + int(H.lo[2])))[:, 0]; ids = np.repeat(np.repeat(ids, 2, 0), 2, 1); flat[Fc == t] = ids[Fc == t][:, None]
        # the compass in cubes of half the size
        r_ = 131; x, z = np.meshgrid((np.arange(-r_, r_) + .5) * .025, (np.arange(-r_, r_) + .5) * .025, indexing='ij'); r = np.hypot(x, z); an = np.degrees(np.arctan2(x, -z)) % 360; M = np.full(r.shape, -1); L1 = [T.cream_stone1, T.pale1, T.brown1, T.black1, T.goldstone1, T.white_stone1, T.green1]
        for a, c in ((3.25, GOLD), (3.20, BLACK), (2.875, GOLD), (2.825, PALE), (2.60, GOLD), (2.575, BROWN), (2.50, GOLD), (2.45, CREAM), (1.30, GOLD), (1.275, BLACK), (1.15, WHITE)): M[r < a] = c
        s = np.abs(np.mod(an + 3, 6) - 3) / 3; t = np.abs(r - 3.04) / .13; M[(r > 2.875) & (r < 3.2) & (s * .55 + t < .92)] = WHITE; M[(r > 2.875) & (r < 3.2) & (s * .55 + t < .42)] = GOLD
        s = np.abs(np.mod(an + 11.25 / 2, 11.25) - 11.25 / 2) / 5.625; t = np.abs(r - 2.7125) / .085; M[(r > 2.6) & (r < 2.825) & (s * .8 + t < .9)] = GREEN
        st = orn.star(x, z, 2.46); [M.__setitem__(st == k, c) for k, c in ((1, BROWN), (2, GOLD), (3, GREEN), (4, WHITE), (5, BLACK), (6, PALE), (7, GOLD))]
        c = (int(round(13.5 / .025)), int(round(12.5 / .025))); part = flat[c[0] - r_:c[0] + r_, c[1] - r_:c[1] + r_]
        for t_, look in enumerate(L1): ids = look.at(*np.ix_(np.arange(-r_, r_) + c[0] + org[0] + int(H.lo[0]), [int(H.lo[1]) + org[1] + 1], np.arange(-r_, r_) + c[1] + org[2] + int(H.lo[2])))[:, 0]; m_ = M == t_; part[m_] = ids[m_][:, None]
        H.stamp(block, *org)
        # carpets lie on it: their pile is one small cube high
    with H.group('rugs', cut=0, mirror=0):
        teal = [T.H.look([c], rough=.97, vary=.12, grain=1) for c in (0x24505a, 0x122c35, 0xc49a52, 0xeadfc8, 0x6e2430, 0x346874, 0xa8463a)]; wine = [T.H.look([c], rough=.97, vary=.12, grain=1) for c in (0x6a1a26, 0x35101a, 0xc89c56, 0xeadfc8, 0x1f4650, 0x83303a, 0xd0885a)]
        for x, z, w, d, tones in ((11, 12.1, 4.2, 3.0, teal), (20, 12.1, 4.2, 3.0, teal), (8.4, 24.6, 4.8, 4.0, wine)): P = orn.carpet(q_(w), q_(d)); ids = np.array([t.ids()[0] for t in tones], np.uint16)[P][:, None, :]; H.stamp(ids, H.c(x - w / 2, 0), H.c(0, 1), H.c(z - d / 2, 2))


# ── what is built in ──
def reception(R, H, T):
    counter(H, T, 15.5, 7.4, 10, 1.1, 1.125, .5, 7); counter(H, T, 5.6, 8.5, 2.8, 1.2, 1.1, .35, 2); counter(H, T, 24.6, 8.5, 3.4, 1.2, 1.1, .35, 2)      # their backs leave .9 m to the tank and stand clear of everybody
    bar(H, T, (27.05, 17.4, 27.75, 20.0), .95)


def pond(R, H, T, x, z, r):
    """a round basin of black and gold marble with water"""
    c = lambda a, b, y0, y1, look: H.shape_(x - b - .05, y0, z - b - .05, x + b + .05, y1, z + b + .05, look, lambda X, Y, Z: (np.hypot(X - x, Z - z) < b) & (np.hypot(X - x, Z - z) >= a)); c(0, r + .1, 0, .025, T.pool1); i = r - .15; B = T.plain_black1; c(i, r + .10, 0, .05, B); c(i, r + .05, .05, .35, B); c(i, r + .10, .35, .40, T.line1); c(i, r + .10, .40, .45, B); c(r + .05, r + .10, .15, .20, T.line1)
    R.extra['pond'] = dict(at=[x, .37, z], r=round(r - .13, 3), floor=.025); R.lamp('area', at=(x, .32, z), to=(0, -1, .01), power=.5, size=(1.2, 1.2), color=(.6, 1, .95))


def reef(R, H, T, x=15.5, z=5.55, w=10.2, d=.8, y0=.85, top=2.75, seed=5):
    """a basin of glass on a plinth of black marble, corals of small cubes in it; the fish swim in the game (docs/js/gfx/voxel/reef.js)"""
    g = np.random.default_rng(seed); x0, x1, z0, z1 = x - w / 2, x + w / 2, z - d / 2, z + d / 2; W, G1 = T.white1, T.line1; b = lambda e, a, c, look: H.box(x0 - e, a, z0 - e, x1 + e, c, z1 + e, look); L = H.look
    b(.05, 0, .10, T.black1); b(.025, .10, .15, T.black1); b(0, .15, y0, T.brown1); b(.025, .175, .20, G1); b(.05, y0 - .075, y0 - .025, T.black1); b(.025, y0 - .025, y0, G1)
    b(0, y0, top, T.bronze1); H.box(x0 + .05, y0, z0 + .05, x1 - .05, top, z1 + .1, None); b(.025, top, top + .10, T.bronze1); b(.05, top + .10, top + .15, W); b(.075, top + .15, top + .175, G1); b(.05, top + .175, 3.775, W); b(.075, 3.775, 3.80, G1); b(.10, 3.80, 3.85, W); b(.15, 3.85, 3.95, W); b(.25, 3.95, 4.05, W); f = H.wall(x0, 0, z1 + .05, 0); n = q_(w)
    f.band(dentils(W, 2, 2, 3, 2), 0, n, q_(3.875), 6 - 2 - 0); f.panel(8, q_(3.05), n - 8, q_(3.70), [(1, 1, W), (1, 2, W), (1, 1, G1), (2, 1, W), (None, 0, T.honey1)]); f.band(beads(G1, 2), 0, n, q_(2.95), 0)
    for i in range(1, 4): u = round(n * i / 4); f.cells(u - 1, q_(y0), -3, u + 1, q_(top), -1, T.bronze1)
    # water: bands of blue that grow lighter upwards, with slanting beams; it shines by itself
    blues = [0x04263f, 0x053352, 0x074267, 0x0a537c, 0x0e6693, 0x137caa, 0x1c93bf, 0x30acd0, 0x55c6de]
    def water(i, j, k): h = np.clip((j * .025 - y0) / (top - y0), 0, 1); beam = np.sin(i * .095 + j * .05) + .7 * np.sin(i * .041 + j * .05 + 2) + .4 * np.sin(i * .21 + j * .05 + 1); return np.floor(np.clip(h ** 1.15 * 6.4 + beam * (.35 + .9 * h) + (dice(i, j, k, 3) - .5) * .9, 0, 8.99))
    B = L(blues, water, rough=.5, glow=.85, vary=.03, grain=1); H.box(x0 + .025, y0, z0 + .025, x1 - .025, top, z0 + .05, B); e = L(blues[2:7], lambda i, j, k: (j * .025 - y0) / (top - y0) * 5, rough=.5, glow=.6, vary=.03, grain=1); H.box(x0 + .025, y0, z0 + .05, x0 + .05, top, z1, e); H.box(x1 - .05, y0, z0 + .05, x1 - .025, top, z1, e)
    # the bed
    glow = dict(rough=.7, glow=.10, vary=.10, grain=1); sand = L([0xecd9ae, 0xdfc795, 0xd0b47e], speck([3, 3, 1], 51, 3), **glow); rock = L([0x6d6272, 0x574e60, 0x82758a, 0x4a5a52], speck([3, 3, 2, 1], 53, 4), **glow); A, C_, Z = H.c(x0 + .05, 0), H.c(y0, 1), H.c(z0 + .05, 2); nx, nz = q_(w - .1), q_(d) - 3; bed = np.zeros((nx, nz), int)
    U, V = np.meshgrid(np.arange(nx), np.arange(nz), indexing='ij'); s = U * .025; bed = np.rint((.12 + .10 * np.abs(np.sin(s * 2.1 + 1)) + .06 * np.sin(s * 5.3)) / .025 * (1.15 - V / nz * .75)).astype(int).clip(1)
    ny = q_(top - y0); Y = np.arange(ny)[None, :, None]; block = Y < bed[:, None, :]; H.cells(A, C_, Z, A + nx, C_ + ny, Z + nz, sand, block); own = np.zeros((nx, ny, nz), bool)
    def put(pts, look):
        """cells (n, 3) of the basin"""
        p = np.unique(np.asarray(pts, int).reshape(-1, 3), axis=0); p = p[(p >= 0).all(1) & (p < (nx, ny - 3, nz)).all(1)]
        if len(p): q = p + (A, C_, Z); H.grid[q[:, 0], q[:, 1], q[:, 2]] = look.at(q[:, 0] + H.lo[0], q[:, 1] + H.lo[1], q[:, 2] + H.lo[2])
    def ball(c, r, sq=1, hole=False): a = int(r + 2); P = np.stack(np.meshgrid(*[np.arange(-a, a + 1)] * 3, indexing='ij'), -1).reshape(-1, 3); m = (P[:, 0] ** 2 + (P[:, 1] / sq) ** 2 + P[:, 2] ** 2) <= r * r; return P[m] + np.rint(c).astype(int)
    colours = [(0xf45a18, 0xff8a40), (0xe0205e, 0xf65a90), (0xf6b010, 0xffd050), (0x7a34b8, 0xa868e0), (0xe83830, 0xfa7060), (0x18a890, 0x58d8c0), (0xe050a4, 0xf890cc), (0xa4c420, 0xd0e458), (0x4c40cc, 0x8078f0), (0xf6ead0, 0xffd0a8)]; two = lambda c, s: L(list(c), speck([2, 1], s, 2), **{**glow, 'glow': .34})
    def branch(o, h, look):
        def arm(p, v, L_, k):
            for t in range(int(L_)): p = p + v; r = k > 1; put([p, p + (0, 0, 0)] if not r else [p + q for q in ((0, 0, 0), (1, 0, 0), (0, 0, 1), (1, 0, 1))], look)
            if k:
                for s_ in (-1, 1) if g.random() < .8 else (-1, 0, 1): v2 = np.array([v[0] * .4 + s_ * g.uniform(.35, .8), 1, g.uniform(-.35, .35)]); arm(p, v2 / np.abs(v2).max(), L_ * .72, k - 1)
        for s_ in np.linspace(-.7, .7, 4): arm(np.array(o, float), np.array([s_, 1, g.uniform(-.2, .2)]), h * .36, 2)
    def fan(o, h, look):
        a = np.arange(-h, h + 1); X, Y_ = np.meshgrid(a, np.arange(0, int(h * 1.5)), indexing='ij'); r = np.hypot(X, Y_ - h * .72); th = np.arctan2(X, Y_ + 2); m = (r < h * .8) & ((np.abs(np.mod(th * 9, 1) - .5) < .22) | (np.abs(np.mod(np.hypot(X, Y_) / 3.6, 1) - .5) < .16)); m |= (np.abs(X) < 1) & (Y_ < h); p = np.argwhere(m); put(np.stack([X[m] + o[0], Y_[m] + o[1], np.full(m.sum(), o[2])], 1), look)
    def pipes(o, h, look, dark):
        for k, a, c in ((1, 0, 0), (.7, 4, 1), (.82, -4, 1), (.5, 2, 4), (.6, -2, 4)):
            q = int(h * k); P = [(o[0] + a + i, o[1] + j, o[2] + c + l) for i in range(-1, 3) for l in range(-1, 3) for j in range(q) if not (i in (-1, 2) and l in (-1, 2))]; put(P, look); put([(o[0] + a + i, o[1] + q - 1, o[2] + c + l) for i in (0, 1) for l in (0, 1)], dark)
    def anemone(o, h, look, tip):
        put(ball(o, h * .4, .6), look)
        for a in range(-int(h * .45), int(h * .45) + 1, 2):
            for c in (-2, 0, 2): q = int(h * .5 + g.integers(3)); put([(o[0] + a, o[1] + j, o[2] + c) for j in range(q)], look); put([(o[0] + a, o[1] + q, o[2] + c)], tip)
    dark = L([0x2a2038], **glow)
    for i in range(26): u = int(nx * (i + .5 + g.uniform(-.3, .3)) / 26); r = g.uniform(4, 9); k = int(g.integers(2, nz // 2)); put(ball((u, bed[np.clip(u, 0, nx - 1), k] - 1, k), r, .7), rock)
    for i in range(46):
        u = int(nx * (i + .5 + g.uniform(-.35, .35)) / 46); back = i % 2 == 0; k = int(nz * (.25 if back else .62) + g.integers(0, 4)); y = int(bed[np.clip(u, 0, nx - 1), min(k, nz - 1)]) + (3 if back else 0); c = colours[int(g.integers(len(colours)))]; c2 = colours[(i * 3 + 1) % len(colours)]; look = two(c, 60 + i % 5); h = (g.uniform(20, 34) if back else g.uniform(9, 16)); kind = (0, 1, 2, 3, 0, 4, 5)[i % 7]; o = (u, y, k)
        if kind == 0: branch(o, h, look)
        if kind == 1: r = h * .36; put(ball((u, y + r * .3, k), r, .8), look); put([p for p in ball((u, y + r * .3, k), r + .6, .8) if (p[0] + 2 * int(2 * math.sin(p[1] * .7))) % 4 == 0], L([c[1]], **{**glow, 'glow': .22}))
        if kind == 2: fan(o, int(h * .72), look)
        if kind == 3: pipes(o, h * .62, look, dark)
        if kind == 4: anemone(o, h * .6, look, two((0xfff4e4, 0xffd8f0), 7))
        if kind == 5: [put([(u + a + int(round(1.4 * math.sin(j * .35 + a))), y + j, k + a % 3) for j in range(int(h * (1.1 + .25 * math.sin(a * 2))))], two((0x3f8a4a, 0x67b060), 9)) for a in range(-4, 5, 2)]
    p0, p1 = z1 - .025, y0; R.add('glass', quad((x0, y0, p0), (x1, y0, p0), (x1, top, p0), (x0, top, p0)), dens=0); R.extra['reef'] = dict(box=[round(v, 3) for v in (x0 + .05, y0, z0 + .05, x1 - .05, top, z1 - .05)])
    words(R, 'Registration', x, 3.19, z1 + .055, size=.42, depth=.016, mat='brass', rim=.011); words(R, 'Registration', x, 3.19, z1 + .055, size=.42, depth=.05, mat='pane_dark'); R.lamp('area', at=(x, top - .02, z), power=3.0, size=(w - .4, .4), color=(.55, .95, 1)); R.lamp('area', at=(x, (y0 + top) / 2, z1 + .06), to=(0, -.1, 1), power=1.6, size=(w - .6, 1.4), color=(.25, .72, 1)); R.lamp('area', at=(x, 3.72, 6.5), to=(0, -.62, -.6), power=1.6, size=(6, .05), color=WARM)


def furnish(R):
    """what stands in the hall, from the library of things; places and turns as in the walk (docs/rpg/js/world3d/rooms/hotel.js says which tiles they shut)"""
    def put(name, *spots, cut=None, **k):
        R.thing(name, **k, **({} if cut is None else {'cut': cut}))
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)
    put('lobby_lion', (15.5, 15.5), dear=1); put('lobby_directory', (24.6, 18.6)); put('sofa_2', (11, 11.0), (20, 11.0)); put('lounge_chair', *[(x + s * 1.6, 12.4, -s * 90) for x in (11, 20) for s in (-1, 1)]); put('lounge_chair_', (24.6, 12.2, -30), (4, 26.8, 130), (27.2, 26.8, -140), model='lounge_chair', lo=True)
    put('coffee_table_round', (11, 12.35), (20, 12.35)); put('borne', (11, 18, 0, .84), (20, 18, 40, .84)); put('flower_urn', (13.2, 27.2), (17.8, 27.2)); R.petals('flower_urn', [lin(0xe88a8f), lin(0xb5304a), lin(0xf6d9c8), lin(0xf2b3a0), lin(0xfbeee0)]); put('orchid_bowl', (11, 12.35, 0, 1, .42), (20, 12.35, 50, 1, .42))
    [put(n, *[(x, z, 70 * i + 9 * len(n), .84) for i, (x, z) in enumerate(q)], model='kentia_brass', lo=n == 'kentia_') for n, q in (('kentia_', ((2.75, 6.3), (2.8, 14.4), (27.25, 6.3), (2.7, 27.3))), ('kentia', ((27.3, 21.3), (11.6, 23.6), (19.4, 23.6))))]; put('potted_lily', (7.4, 27.3, 0, .8), (24.4, 27.2, 60, .8), (9.75, 5.6, 0, .75), (21.25, 5.6, 90, .75))
    gallery_ = [(x, z, 40 * i, .7, G) for i, (x, z) in enumerate(((5.8, 1.2), (12, 1.2), (19, 1.2), (25.2, 1.2), (.4, 10), (.4, 19.6), (29.6, 10), (29.6, 19.6)))]; put('kentia_gallery', *gallery_[:4], model='kentia_brass', lo=True, mirror=0); put('kentia_side', *gallery_[4:], model='kentia_brass', lo=True, mirror=0, fine=1)
    ropes = [((3.2 + 1.4 * i, 4.75), 0) for i in range(2)] + [((24.1 + 1.4 * i, 4.75), 0) for i in range(2)] + [((x, 12.3 - 1.4 * i), 90) for x in (13.5, 17.5) for i in range(2)]
    put('rope_140', *[(p[0] + (.7 if not r else 0), p[1] - (.7 if r else 0), r) for p, r in ropes], lo=True); put('stanchion', *sorted({(round(p[0] + (1.4 * k if not r else 0), 3), round(p[1] - (1.4 * k if r else 0), 3)) for p, r in ropes for k in (0, 1)}), lo=True)
    put('floor_lantern', *[(x, z) for x in (11.6, 19.4) for z in (21.5, 26.4)], lo=True); put('luggage_cart', (2.9, 11.4, 70), (4.6, 16.6, -30)); put('luggage_cart_loaded', (5.4, 11.9, 12), (26.8, 11.7, -75), lo=True); put('luggage_pile', (5.4, 22.2, 20), lo=True); put('suitcase_leather', (2.8, 8.9, 80), (3.0, 9.6, 100, .85), (12.9, 9.3, 15, .9), (7.0, 23.2, 40), (3.6, 20.6, -25, .9), lo=True)
    put('grand_piano', (8.6, 24.4, 0), lo=True); put('wedding_arch', (21.9, 21.2)); put('balloon_bunch', (20.3, 21.4), (23.6, 21.4, 60), (9.2, 20.4, 30), lo=True, crisp=1); put('notice_stand', (3.1, 18.7, 62)); put('console_table', (27.72, 13.0, -90)); put('table_lamp', (27.72, 12.7, 0, 1, .82))
    put('monitor', *[(x + .52, 7.22, 180 + 22, 1, .82) for x in (12.3, 15.4, 18.6)], (4.85, 8.38, 162, 1, .82), (24.0, 8.38, 162, 1, .82), lo=True); put('keyboard', *[(x, 7.08, 180, 1, .82) for x in (12.3, 15.4, 18.6)], lo=True); put('phone', (13.6, 7.15, 180, 1, .82), (17.3, 7.15, 180, 1, .82), (6.2, 8.3, 180, 1, .82), (25.3, 8.3, 180, 1, .82), lo=True)      # beside the clerks, never through them; put('desk_bell', *[(x, 7.72, 0, 1, 1.12) for x in (12.9, 16.1, 18.0)], (6.4, 8.92, 0, 1, 1.1), (25.6, 8.92, 0, 1, 1.1), lo=True); put('orchid_bowl', (11.55, 7.74, 0, .8, 1.12), (19.45, 7.74, 0, .8, 1.12)); put('table_lamp', (10.95, 7.74, 0, 1, 1.12), (20.05, 7.74, 0, 1, 1.12))
    put('tea_urn', *[(27.35, 18.7 + dz, -90, 1, .95) for dz in (-.8, -.35, .1)], lo=True); put('glass_tumblers', (27.35, 19.35, -90, 1, .95), lo=True)
