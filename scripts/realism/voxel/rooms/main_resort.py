"""The main casino floor in cubes: mahogany, honey silk and gold leaf, four palm columns round the pit, over it two sunk vaults with a lotus of light and the lantern dragon, a lily pond woven underfoot,
the cage with its jackpot, rows, an island and a carousel of machines, the winner's stage, guest services, the prize car, Betty's front. The plan is the walk's (../../world/export-plan.mjs)."""
import math
import numpy as np
import carpets, masonry
import ornament as orn
from cubes_seas import *

H_ = 5.6; X0, X1, Z0, Z1 = 2, 28, 2, 28; HALL = (X0, Z0, X1, Z1); FRIEZE = 4.35; PIT = (8.8, 7.8, 22.2, 17.2)
COLUMNS = [(x, z) for x in (9.4, 21.6) for z in (8.6, 16.4)]


def build(R):
    R.volume = (2.6, 2.6, 27.4, 27.6, 2.07, [.4, 1.3, 2.7, 4.6]); R.layers = {'always': dict(spp=24)}; R.world = None; R.cubes = True; R.even = True; R.extra['materials'] = {k: dict(v) for k, v in MATS.items()}; R.coarse = dict(least=dict(cage=2, lotus=2, **{f'neon_palm{i}': 2 for i in range(4)}), flat=('rugs',), twice={k: (3, None) for k in ('lotus', *(f'neon_palm{i}' for i in range(4)))})
    R.bold = dict(fat=.004, tone=(.90, .64, .30), space=1.08); R.extra['crowd'] = {'mirror': 9, 'small': .17, 'shade': 10, 'lost': .006}; R.under = [(2.0, 21.0, 3.95, 26.0)]
    R.look = 'always'; R.extra['grade'] = {'contrast': 1.24, 'sat': 1.1, 'bloom': .15}; R.extra['deep'] = [.5, 2.0]; R.white = (1.62, 1.72, 1.95); R.cell = 60; box_ = ((X0, 0, Z0), (X1, H_, Z1)); R.probes = [((15.5, 2.2, 19.5), *box_), ((15.5, 2.4, 10.6), *box_), ((5.4, 2.2, 14.5), *box_), ((25.4, 2.2, 14.5), *box_)]
    R.camera = dict(roof=H_ - .1, min=[X0 + .5, Z0 + 1], max=[X1 - .5, 36], end=Z1 - .3, front=True, back=.015, walls=[X0, X1, Z1 - .09]); R.signed = ['registration_lobby', 'high_limit_salon', 'staff_corridor', 'race_sports_book', 'casino_floor_south', 'betty_bar']; R.seats = [(22, 3.3), (25, 3.3), (26.7, 8.9), (6.35, 10.41), (3.3, 18.55)]; R.keep = []
    R.views = dict(game=((15.5, 2.9, 27.4), (15.5, 2.0, 18), 46), south=((15.5, 2.9, 33.4), (15.5, 2.0, 24), 46), pit=((15.5, 2.9, 20.6), (15.5, 2.0, 11), 46), west=((9.5, 2.9, 17), (6.6, 2.0, 7), 46), east=((22.5, 2.9, 17.5), (24, 2.0, 8), 46), cage=((7, 2.9, 11.6), (6.4, 2.1, 3), 46), lounge=((9, 2.9, 32), (8.5, 1.8, 22), 46), car=((22.5, 2.9, 32), (22.5, 1.8, 22), 46), plan=((15.5, 25, 15.6), (15.5, 0, 15.5), 62), up=((15.5, 1.7, 21), (15.5, 5.6, 12), 60), betty=((9.5, 2.6, 26), (3, 1.6, 23.2), 46), doors=((8.6, 2.9, 22), (2, 1.7, 14.6), 46), north=((15.5, 2.9, 11.5), (14, 2.0, 2), 46))
    H = R.hall = masonry.Hall((-.8, -.2, -.6), (30.8, 8.2, 30)); H.seeds = [(15.5, 2, 21.5)]; T = seas(H); H.fields[''] = {'cut': 0}; T.silk = H.look([0xe4d2ae, 0xd3bd92], silk_(), rough=.55, vary=.05)
    shell(R, H, T); overhead(R, H, T); ground(R, H, T); west(R, H, T); north(R, H, T); pit(R, H, T); lobby_side(R, H, T); around(R, H, T)


def shell(R, H, T):
    H.carve((X0, 0, Z0), (X1, H_, Z1), T.silk); H.box(X0 - .1, 0, Z1, X1 + .1, H_, Z1 + .1, T.silk); W = H.walls(HALL); n, w, e, s = (W[k][0] for k in 'nwes'); un = lambda x: x - X0; uw = lambda z: Z1 - z; ue = lambda z: z - Z0; us = lambda x: X1 - x
    H.carve((14, 0, 26), (17, H_, 29.4), T.silk); H.box(14, 0, 27.95, 17, H_, 29.4, None)      # the way to the lobby
    # what stands between the pieces of wall: (where, half width)
    cuts = dict(n=[(5.6, 3.7), (15.5, 1.8)], w=[(15.5, 1.75), (23.5, 2.6)], e=[(15.5, 1.75)], s=[(15.5, 1.75)]); posts = dict(n=[9.7, 13.45, 17.55, 19.3, 26.75], w=[5.0, 7.0, 10.3, 13.2, 17.8, 20.5, 26.6], e=[4.6, 9.0, 13.2, 17.8, 21.4, 25.4], s=[3.4, 8.2, 13.2, 17.8, 22.8, 27.6])
    for k, wall_, u in (('n', n, un), ('w', w, uw), ('e', e, ue), ('s', s, us)):
        L = W[k][1]; c = sorted([(u(p) - a, u(p) + a, 1) for p, a in cuts[k]] + [(u(p) - .30, u(p) + .30, 0) for p in posts[k]]); a = 0
        for b0, b1, _ in c + [(L, L, 0)]: b0 > a + .1 and lining(H, T, wall_, a, b0, H_ - .45, frieze=FRIEZE); a = max(a, b1)
        for p, d in cuts[k]: a, b = q_(u(p) - d), q_(u(p) + d); wave(H, T, wall_, a, b, q_(FRIEZE), q_(H_ - .45 - FRIEZE)); wall_.cells(a, q_(3.4) if k != 'n' or p > 10 else 0, -1, b, q_(FRIEZE), 0, T.silk, 'full')
        for p in posts[k]: q = {'n': (p, Z0, 0), 'w': (X0, p, 90), 'e': (X1, p, -90), 's': (p, Z1, 180)}[k]; pil(H, T, *q, FRIEZE); wall_.cells(q_(u(p)) - 12, q_(FRIEZE), 0, q_(u(p)) + 12, q_(H_ - .45), 1, T.teal)
        for p in posts[k]: wave(H, T, wall_, q_(u(p) - .30), q_(u(p) + .30), q_(FRIEZE), q_(H_ - .45 - FRIEZE))
    cornice(H, T.dark, HALL, H_, .85)
    # north: the recess of the high limit salon
    H.carve((13.9, 0, .9), (17.1, 3.35, 2), T.mahogany); archway(H, T, n, un(13.95), un(17.05), 3.3, .3); b = H.wall(15.5, 0, .9, 0); leather(R, H, T, b, 2.3, 2.75); R.lamp('area', at=(15.5, 3.28, 1.4), power=3.6, size=(1.6, .4), color=GLOW); shell_(H, T, n, un(15.5), 3.62, .34)
    sign(R, T, 'High Limit', 15.5, 3.0, 2.12, 0, 2.8, .56, None, .46, .12, both=False, fat=.007)
    # west and east: the doors of the sports book and of the south floor
    for wall_, u, x, r in ((w, uw, X0, 90), (e, ue, X1, -90)):
        s_ = 1 if r == 90 else -1; archway(H, T, wall_, u(15.5) - 1.5, u(15.5) + 1.5, 3.0); H.box(x - .3 if s_ > 0 else x, -.05, 14.0, x if s_ > 0 else x + .3, 0, 17.0, T.black); doors(R, H, T, wall_, x, 15.5, u(15.5)); shell_(H, T, wall_, u(15.5), 3.32, .40)
    sign(R, T, 'Sports Book', X0 + .45, 3.40, 15.5, 90, 3.0, .56, T.teal1, .36, .14, rods=H_); sign(R, T, 'Casino South', X1 - .45, 3.40, 15.5, -90, 3.0, .56, T.teal1, .36, .14, rods=H_)
    for x, z, r in ((9.7, Z0 + .18, 0), (19.3, Z0 + .18, 0), (X0 + .02, 12.0, 90), (X1 - .02, 17.4, -90)): eye(H, T, x, 3.95, z, r)
    # lamps along the walls
    for x, z, r in [(x, Z0, 0) for x in (11.0, 12.6)] + [(X0, z, 90) for z in (6.0, 11.4, 12.5, 18.9)] + [(X1, z, -90) for z in (3.4, 7.4, 11.4, 19.6, 26.6)]:
        W_ = H.wall(x, 0, z, r); sconce(H, T, W_, 0, 2.55); a = math.radians(r); R.lamp('point', at=(x + .28 * math.sin(a), 2.72, z + .28 * math.cos(a)), power=.22, radius=.06, color=COVE)


def leather(R, H, T, w, wide, h):
    """a pair of padded doors in burgundy leather with brass, their middle at u = 0"""
    n, v = q_(wide / 2), q_(h); w.cells(-n - 3, 0, 0, n + 3, v + 3, 2, T.gold1); w.cells(-n - 1, 0, 0, n + 1, v + 1, 3, T.mahogany1)
    for s in (0, 1):
        a = -n if s == 0 else 1; b = a + n - 1; w.cells(a, 1, 3, b, v, 4, T.gold1); w.cells(a + 1, 2, 3, b - 1, v - 1, 4, T.burgundy1); m = (b - a - 6) // 10
        for i in range(m):
            for k in range((v - 8) // 10): p, q = a + 3 + i * 10, 4 + k * 10; w.cells(p, q, 4, p + 9, q + 9, 5, T.burgundy1); w.cells(p + 2, q + 2, 5, p + 7, q + 7, 6, T.burgundy1); w.cells(p + 9, q + 9, 4, p + 10, q + 10, 5, T.gold1)
        c = b - 4 if s == 0 else a + 2; w.cells(c, 34, 6, c + 2, 62, 8, T.brass1); w.cells(c, 36, 4, c + 2, 38, 6, T.brass1); w.cells(c, 58, 4, c + 2, 60, 6, T.brass1)


def overhead(R, H, T):
    for x in (6.5, 15.5, 24.5): R.lamp('area', at=(x, 4.2, 27.6), to=(0, -.4, -1), power=15, size=(7.5, .5), color=WARM)      # from the front, or what the walker sees of people and things would lie in the dark
    with H.group('ceiling', cut=0):
        H.box(X0 - .1, H_, Z0 - .1, X1 + .1, H_ + .1, Z1 + .1, T.walnut); H.box(14, H_, Z1, 17, H_ + .1, 29.4, T.walnut)
        coffers(R, T, (X0 + .55, 17.6, X1 - .55, Z1 - .45), H_, (9, 4), 3.4); coffers(R, T, (X0 + .55, Z0 + .55, X1 - .55, 7.4), H_, (9, 2), 3.4); coffers(R, T, (X0 + .55, 7.4, 8.4, 17.6), H_, (2, 4), 3.4); coffers(R, T, (22.6, 7.4, X1 - .55, 17.6), H_, (2, 4), 3.4)
        f = dome(R, T, PIT, H_, .8, look=T.sea); q = (f[0] + 1.3, f[1] + 1.0, f[2] - 1.3, f[3] - 1.0); q = tuple(round(v / .05) * .05 for v in q); g = dome(R, T, q, f[4], .8)
        for x in np.linspace(q[0] + .6, q[2] - .6, 7): [(lamp(H, T, round(x / .05) * .05, f[4], round(z / .05) * .05), R.lamp('spot', at=(x, f[4] - .04, z), power=16, angle=40, blend=.8, radius=.05, color=WARM)) for z in (f[1] + .5, f[3] - .5)]
        for z in np.linspace(q[1] + .6, q[3] - .6, 4): [(lamp(H, T, round(x / .05) * .05, f[4], round(z / .05) * .05), R.lamp('spot', at=(x, f[4] - .04, z), power=16, angle=40, blend=.8, radius=.05, color=WARM)) for x in (f[0] + .65, f[2] - .65)]
    T.lilypad = H.look([0x2f8f66], rough=.45, glow=.35, vary=.05)
    # the lotus: three rings of petals of light under the upper vault, its stem to the ceiling
    x, z = 15.5, 12.5
    with H.group('lotus', light=0, cut=0, mirror=0):
        H.box(x - .05, 4.6, z - .05, x + .05, g[4], z + .05, T.gold); drum(H, x, z, 0, .35, g[4] - .10, g[4], T.gold); lotus(H, T, x, 4.30, z, 2.1, 2, tones=[H.look([c], rough=.4, glow=g, vary=.06) for c, g in ((0xff7280, 1.25), (0xff9040, 1.7), (0xffe2ae, 2.6))], rings=(9, 9, 6)); drum(H, x, z, 0, .30, 4.15, 4.30, T.gold); drum(H, x, z, 0, .15, 4.0, 4.15, T.bulb)
        for i in range(9): blade(H, (x, 4.35, z), i * 40 + 20, [(.2, 0), (1.0, -.12), (1.7, .02), (2.35, .34)], .34, T.lilypad, T.lilypad, T.gold, .2, 0, 2, .2, .7)
    R.lamp('area', at=(x, 3.95, z), power=17, size=(2.4, 2.4), color=(1, .80, .56)); R.lamp('area', at=(x, 5.9, z), to=(0, 1, .01), power=3.5, size=(2.6, 2.6), color=(1, .62, .42))
    for i in range(6): a = i * TAU_ / 6; R.lamp('area', at=(x + 2.5 * math.sin(a), 4.7, z + 2.5 * math.cos(a)), to=(math.sin(a), .1, math.cos(a)), power=1.1, size=(1.4, .6), color=(1, .60, .42))
    lap = [15.5, 13.2, 6.1, 4.0, 58, .14]; [put(R, n, *[(15.5, 0, 0, 1, 4.75)] * k, cut=0, lap=lap) for n, k in (('dragon_head', 1), ('dragon_tail', 1), ('dragon_link', 15))]; swim(R, lap)
    for i in range(8): a = i * TAU_ / 8; R.lamp('area', at=(15.5 + 6.1 * math.sin(a), 4.45, 13.2 + 4 * math.cos(a)), power=.5, size=(1.6, .4), color=(1, .42, .22))


def swim(R, lap, gap=.50):
    """the dragon's places at the start; the game moves it round (`lap` of its things)"""
    cx, cz, a, b = lap[:4]; t = np.linspace(0, TAU_, 4000); L = np.r_[0, np.cumsum(np.hypot(*np.diff([a * np.sin(t), b * np.cos(t)], axis=1)))]; where = lambda s: float(np.interp(np.mod(s, L[-1]), L, t)); k = 0; new = []
    for q in R.puts:
        if not q[0].startswith('dragon'): new.append(q); continue
        s = 11.5 + (0 if q[0] == 'dragon_head' else -.55 - 15 * gap - .05 if q[0] == 'dragon_tail' else -.60 - k * gap); k += q[0] == 'dragon_link'; u = where(s); new.append((q[0], cx + a * math.sin(u), 4.75, cz + b * math.cos(u), math.degrees(math.atan2(a * math.cos(u), -b * math.sin(u))), 1.0, 0))
    R.puts[:] = new


# ── the floor ──
def ground(R, H, T):
    n, m = int((X1 - X0) / .05), int((29.4 - .9) / .05); z00 = .9; X, Z = np.meshgrid(X0 + (np.arange(n) + .5) * .05, z00 + (np.arange(m) + .5) * .05, indexing='ij'); i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); inn = lambda a, b, c, d: (X > a) & (X < a + c) & (Z > b) & (Z < b + d)
    path = inn(14, 6, 3, 2) | inn(6, 7, 1.6, 12) | inn(22.4, 7, 1.6, 12) | inn(2, 18, 26, 1.4) | inn(14, 19, 3, 10.4) | inn(2, 14, 4.6, 3) | inn(23.4, 14, 4.6, 3) | inn(6, 6.4, 18, 1.4); wood = inn(3.9, 19.4, 10.1, 8.6); black = inn(17, 19.4, 11, 8.6); vip = inn(13, 0, 5, 6.4) & ~path; pit_ = inn(8.6, 7.6, 13.8, 10) & ~path
    carpet_ = ~(path | wood | black)
    with H.group('floor', mirror=.42, cut=0):
        CREAM, PALE, BROWN, BLACK, GOLD, WHITE, GREEN, OAK, OAK2, WAL = range(10); oak = H.look([0x74492c, 0x7e5233, 0x693f26], lambda i, j, k: dice(i // 3, 0, k // 3, 5) * 3, rough=.2, vary=.08, coat=.6); oak2 = H.look([0x8f6340, 0x986b47], lambda i, j, k: dice(i // 3, 0, k // 3, 6) * 2, rough=.2, vary=.08, coat=.6); L = [T.cream_stone, T.pale, T.brown, T.black, T.goldstone, T.white_stone, T.green, oak, oak2, T.mahogany]; F = np.zeros((n, m), int)
        # paths of cream marble with a chain of lozenges, dark borders
        e = carpets.edge(path); F[path] = CREAM; F[path & (e < 5)] = BLACK; F[path & (e == 5)] = GOLD; F[path & (e == 0)] = GOLD; run = i + j; F[path & (e > 0) & (e < 5) & (np.abs(np.mod(run, 10) - 4.5) + np.abs(e - 2.5) * 1.0 < 1.6)] = GOLD
        core = carpets.edge(path & (e > 5)); c = path & (e > 9)
        for cx, cz, along in [(6.8, z, 1) for z in np.arange(8.2, 18, 1.4)] + [(23.2, z, 1) for z in np.arange(8.2, 18, 1.4)] + [(x, 18.7, 0) for x in np.arange(3.0, 28, 1.4)] + [(x, 7.1, 0) for x in np.arange(8.2, 22.5, 1.4)]:
            d = np.abs(X - cx) / (.46 if not along else .33) + np.abs(Z - cz) / (.46 if along else .33); q = path & (d < 1); F[q] = BROWN; F[q & (d < .84)] = GOLD; F[q & (d < .70)] = GREEN; F[q & (d < .30)] = WHITE
        # herringbone of oak in a frame of walnut
        e = carpets.edge(wood); F[wood] = OAK; a, b = i + j, i - j; s = 8; u, v = np.mod(i // 2, 12), np.mod(j // 2, 12); hb = np.mod(np.floor((i + 0) / 3).astype(int) + np.floor(j / 3).astype(int), 8) < 4; F[wood & hb] = OAK2; F[wood & (np.mod(i, 3) == 0) & hb & (np.mod(j // 3 + i // 3, 4) == 0)] = OAK; F[wood & (e < 6)] = WAL; F[wood & (e == 6)] = GOLD; F[wood & (e == 0)] = GOLD
        # black marble round the car: slabs, a ring of gold, rays
        e = carpets.edge(black); F[black] = BLACK; g = (np.minimum(np.mod(i - 7, 24), 24 - np.mod(i - 7, 24)) + np.minimum(np.mod(j - 3, 24), 24 - np.mod(j - 3, 24))); F[black & (g <= 2)] = GOLD; r = np.hypot(X - 21.6, Z - 23.0); an = np.degrees(np.arctan2(X - 21.6, Z - 23.0)); ring = black & (r < 3.05); F[ring] = BLACK; F[ring & (r > 2.98)] = GOLD; F[ring & (r > 2.55) & (r < 2.95)] = CREAM; F[ring & (r > 2.60) & (r < 2.90) & (np.abs(np.mod(an, 15) - 7.5) / 7.5 * .9 + np.abs(r - 2.75) / .15 < .95)] = GREEN; F[ring & (r > 2.48) & (r < 2.55)] = GOLD; F[black & (e < 6)] = BROWN; F[black & (e == 6)] = GOLD; F[black & (e == 0)] = GOLD
        tiles(H, F, L, X0, z00, path)
    with H.group('floor_dark', mirror=.16, cut=0): tiles(H, F, L, X0, z00, wood | black)      # dark stone mirrors lamps, not the hall: more would turn it grey
    with H.group('pile', mirror=0, cut=0):
        wool = lambda *c: [H.look([v], rough=.97, vary=.12) for v in c]; C = carpets.seas(n, m, 8, 6); e = carpets.edge(carpet_); C = carpets.bordered(C, e, i + j); C[vip] = 0; q = carpets.dot(i, j, 6) & vip; C[q] = 1; ev = carpets.edge(vip | (path & inn(13, 0, 5, 6.4))); C[vip & (ev < 7)] = 3; C[vip & ((ev == 0) | (ev == 6))] = 4
        tiles(H, C, wool(0x6d1524, 0x500e1b, 0x182446, 0x101934, 0xc8923e, 0xb42a34, 0xe8785a, 0x14707a, 0x4fa88c, 0xeadab6, 0x9a6a30), X0, z00, carpet_)
    with H.group('rugs', mirror=0, cut=0):
        w1 = lambda *c: [H.look([v], rough=.97, vary=.12, grain=1) for v in c]; rug(H, carpets.pond(q_(12.8), q_(8.8)), 15.5, 12.5, w1(0x0d4650, 0x0a363f, 0x15606a, 0xd09c48, 0xcc3f62, 0xee9aa2, 0xf0dfc2, 0x1d6a48, 0x55a06a, 0x9c2140, 0x111820)); teal = w1(0x0d4650, 0x0a2f38, 0xd09c48, 0xf0dfc2, 0x9c2140, 0x15606a); wine = w1(0x6b1430, 0x3a0a1a, 0xd09c48, 0xf0dfc2, 0x14555e, 0x84203a); plum = w1(0x3a0f22, 0x240815, 0xc8923e, 0xf0dfc2, 0x9c2140, 0x5a1a30); moss = w1(0x14402a, 0x0c2a1b, 0xc8923e, 0xf0dfc2, 0xb4502a, 0x1f5a3c); sea = w1(0x14303a, 0x0c2028, 0xc8923e, 0xf0dfc2, 0x9c2140, 0x1d4a56)
        rug(H, carpets.runner(q_(2.3), q_(7.4)), 15.5, 22.9, teal); rug(H, carpets.runner(q_(2.0), q_(4.2)), 15.5, 3.9, wine); rug(H, carpets.deco(q_(7.0), q_(1.8)), 5.6, 5.05, plum); rug(H, carpets.deco(q_(6.4), q_(2.2)), 23, 4.55, plum); rug(H, carpets.deco(q_(5.2), q_(5.2)), 4.75, 9.5, sea); rug(H, carpets.deco(q_(3.0), q_(5.4)), 24.6, 9.7, moss); rug(H, orn.carpet(q_(5.0), q_(2.6)), 9.2, 25.55, w1(0x17404a, 0x0f2a32, 0xd09c48, 0xf0dfc2, 0x8a2436, 0x24606a, 0xb4502a))
        g = np.random.default_rng(12); cs = w1(0xe8455a, 0xf0b93a, 0x3aa6b0, 0xf4ecd8, 0x58b070)
        for _ in range(150): x, z = 7.2 + g.normal(0, .95), 22.05 + g.normal(0, .42); H.box(x, 0, z, x + .025 * g.integers(1, 3), .025, z + .025, cs[int(g.integers(5))])


def tiles(H, F, L, x0, z0, where, y=-.05):
    """a floor from numbers, one a cube of 5 cm"""
    org = (H.c(x0, 0), H.c(y, 1), H.c(z0, 2)); n, m = F.shape; flat = np.zeros((n * 2, m * 2), np.uint16)
    for t, look in enumerate(L):
        q = where & (F == t)
        if not q.any(): continue
        ids = look.at(*np.ix_(np.arange(0, n * 2, 2) + org[0] + int(H.lo[0]), [int(H.lo[1]) + org[1]], np.arange(0, m * 2, 2) + org[2] + int(H.lo[2])))[:, 0]; big = np.repeat(np.repeat(np.where(q, ids, 0), 2, 0), 2, 1); flat = np.where(big > 0, big, flat)
    B = np.repeat(flat[:, None], 2, 1).astype(np.uint16); a = H.grid[org[0]:org[0] + n * 2, org[1]:org[1] + 2, org[2]:org[2] + m * 2]; B[(a[:, :] == masonry.BEYOND) | (a == 0)] = 0; H.stamp(B, *org)


def rug(H, P, x, z, looks_): ids = np.array([t.ids()[0] for t in looks_], np.uint16)[P][:, None, :]; H.stamp(ids, H.c(x, 0) - P.shape[0] // 2, H.c(0, 1), H.c(z, 2) - P.shape[1] // 2)


# ── what stands ──
def north(R, H, T):
    with H.group('cage', cut=1, dry=1): till(R, T, 2.0, 9.2, 2.0, 4.0, 4.55, 4)
    put(R, 'monitor', *[(2.9 + 1.8 * i, 3.35, 180, .9, 1.02) for i in range(4)], lo=True, cut=1); put(R, 'safe', (3.2, 2.75), (7.7, 2.75), lo=True, cut=1)
    slots(R, T, row(19.5, 2.5, 7, 0), 0)
    with H.group('crowns', cut=0, dry=1): sign(R, T, 'Fortune Row', 23, 2.72, 2.35, 0, 7.0, .52, None, .43, .16, both=False, crest=False, lamp_=.5, at_=(-1.75, 1.75), fat=.007); H.box(19.5, 0, 2.0, 26.5, 2.45, 2.075, T.mahogany1); H.box(19.4, 2.40, 2.0, 26.6, 2.45, 2.5, T.gold1); [H.box(x - .05, 0, 2.0, x + .05, 2.45, 2.5, T.gold1) for x in (19.45, 26.55)]; screen(R, T, 'fortune_favours', 23.2, 3.62, 2.0, 0, 3.8, .80, .10, .6)
    picture(H, T, H.wall(11.8, 0, 2, 0), 0, 1.95, carpets.sunset(70, 46), 1, 1); R.lamp('area', at=(11.8, 2.95, 2.55), to=(0, -.8, -.6), power=1.2, size=(1.4, .05), color=WARM)
    put(R, 'drape', (11.8, 2.2, 0, 1.04, .10), model='drape_tied', tint=(.62, .10, .14), cut=0)      # one pair, open: the picture is there to be looked at
    put(R, 'gilt_lion', (13.25, 2.7, 0, .72, .30), (17.75, 2.7, 0, .72, .30), cut=1)
    for x in (13.25, 17.75):
        with H.group('plinths', cut=1, dry=1): b = lambda e, y0, y1, look: H.box(x - .45 - e, y0, 2.7 - .55 - e, x + .45 + e, y1, 2.7 + .55 + e, look); b(0, 0, .10, T.black1); b(-.025, .10, .125, T.gold1); b(-.05, .125, .25, T.mahogany1); b(-.025, .25, .275, T.gold1); b(0, .275, .30, T.black1)
    rope(R, 13.6, 4.9, 90, 2, 1.0); rope(R, 17.4, 4.9, 90, 2, 1.0)


def west(R, H, T):
    with H.group('tower', cut=1, gives=1, dry=1): carousel(R, T, 4.6, 9.4, 'tower_gold', clear=.3)
    slots(R, T, row(2.5, 16.6 + .45, 4, 90), 2)
    picture(H, T, H.wall(2, 0, 8.6, 90), 0, 2.75, carpets.ace(80, 44), 1, 1); R.lamp('area', at=(2.5, 3.5, 8.6), to=(-.6, -.8, 0), power=.7, size=(.05, 1.4), color=WARM)
    put(R, 'service_cart', (3, 6.4, 38), lo=True); put(R, 'chip_stacks', (3, 6.4, 38, 1, 1.0), lo=True); put(R, 'kentia', (2.75, 13.0, 40, .84), model='kentia_brass')


def pit(R, H, T):
    for i, (x, z) in enumerate(COLUMNS):
        with H.group(f'palm{i}', cut=1, gives=1): palmtree(H, T, x, z, H_, .25, own=f'neon_palm{i}')
        uplit(R, x, z, H_ - 1.2, 1.5, .52)
    with H.group('boxes', cut=1): [divider(R, T, x, z, 3.0, 0, d=.45, seed=i) for i, (x, z) in enumerate(((10.6, 7.55), (20.4, 7.55), (10.6, 17.6), (20.4, 17.6)))]
    with H.group('crowns', cut=0, dry=1): [sign(R, T, 'Table Games', x, 3.55, 7.45, 0, 2.7, .54, None, .36, .16, rods=H_, crest=True) for x in (12.3, 18.7)]
    put(R, 'host_podium', (15.5, 9.3, 180, 1.15), cut=0); put(R, 'blackjack_table', (15.5, 12.75), (19.5, 11.95, 0, 1)); put(R, 'poker_table', (11.5, 16.05, 0, 1.12)); put(R, 'roulette_table', (19.4, 16.05, 0, 1.1)); put(R, 'craps_table', (11.47, 11.95, 0, .98))
    chairs = [(14.3, 14.0, 160), (15.5, 14.15, 180), (16.7, 14.0, 200), (18.97, 13.1, 170), (20.03, 13.1, 190), (19.2, 17.12, 180), (18.2, 17.1, 175), (10.7, 17.12, 170), (11.55, 17.18, 180), (12.4, 17.12, 190), (9.95, 16.1, 90), (13.05, 16.1, -90)]; put(R, 'table_chair', *chairs, lo=True, tint=(.75, .30, .34))
    with H.group('dice', cut=1, gives=1): dice_fountain(R, T, 15.4, 16.2, 1.0)
    for x, z, p in ((15.5, 12.6, 26), (11.4, 11.95, 26), (19.5, 11.95, 22), (11.5, 16.05, 24), (19.4, 16.05, 26), (15.4, 16.2, 20)): R.lamp('spot', at=(x, 5.4, z), power=p, angle=36, blend=.85, radius=.08, color=WARM)
    slots(R, T, row(27.5, 5.4, 7, -90), 0); slots(R, T, row(27.5, 17, 4, -90), 3)
    with H.group('spine', cut=1, gives=1): island(R, T, 23.2, 9.6, 2, 'Tiki Gold', 0, T.jade1, bare=(0, 1))


def lobby_side(R, H, T):
    betty(R, H, T); stage(R, H, T)
    with H.group('desk', cut=1): desk(R, T, 10.5, 22.6, 2.8, .75, 'Guest services')
    put(R, 'monitor', (11.2, 22.5, 170, 1, 1.075), lo=True); put(R, 'desk_bell', (10.4, 22.78, 0, 1, 1.075), lo=True); put(R, 'orchid_bowl', (9.5, 22.6, 0, .8, 1.075)); put(R, 'table_lamp', (11.65, 22.55, 0, .9, 1.075)); R.lamp('point', at=(11.65, 1.45, 22.55), power=.25, radius=.1, color=COVE)
    put(R, 'sofa_3', (9.2, 24.5), tint=(.25, .62, .64)); put(R, 'lounge_chair', (7.15, 25.7, 90), (11.3, 25.7, -90), tint=(.25, .62, .64)); put(R, 'coffee_table_round', (9.2, 25.8, 0, .9)); put(R, 'orchid_bowl', (9.2, 25.8, 30, .8, .38))
    with H.group('table', cut=1): turntable(R, T, 21.6, 23.0, 2.05)
    put(R, 'prize_car', (21.6, 23.0, 32, .84, .175), cut=1, spin=48, dear=1)
    for dx, dz in ((-1.6, -1.2), (1.6, -1.2), (-1.6, 1.4), (1.6, 1.4)): R.lamp('spot', at=(21.6 + dx, 5.45, 23.0 + dz), to=(-dx * .16, -1, -dz * .16), power=30, angle=38, blend=.8, radius=.05, color=(1, .96, .90))
    for x, z, a in ((19.75, 21.55, 39), (23.45, 21.55, -39), (19.75, 24.45, -39), (23.45, 24.45, 39)): rope(R, x, z, a, 1, 1.40)      # across the corners: what is roped off is the map's own square
    with H.group('boxes', cut=1): divider(R, T, 21.6, 26.4, 3.6, 0, seed=7, text='Win this car tonight')
    put(R, 'kiosk', (27.4, 22.4, -90)); put(R, 'atm', (27.45, 23.8, -90)); put(R, 'kentia', (26.9, 26.3, 290, .84), model='kentia_brass'); put(R, 'ginger_pot', (12.6, 20.6, 0, .8), (18.4, 20.6, 140, .8), lo=True); put(R, 'lily_big', (12.7, 26.3, 40), (18.3, 26.3, 140), model='ginger_pot', lo=True)


def stage(R, H, T, x=7.2, z=20.6):
    """the winner's corner: a step in red with gold, a cheque as large as a door on an easel, curtains of gold behind it"""
    with H.group('stage', cut=1, gives=1):
        q = lambda e, y0, y1, look: H.box(x - 1.5 - e, y0, z - .75 - e, x + 1.5 + e, y1, z + .75 + e, look); q(0, 0, .15, T.mahogany1); q(.025, .15, .175, T.gold1); q(0, .15, .20, T.red_pile); w = H.wall(x, 0, z + .75, 0); w.panel(-56, 1, 56, 6, [(1, 1, T.gold1)])
        c = H.wall(x, .35, z - .30, 0); c.cells(-48, 0, 0, 48, 44, 2, T.ivory1); c.frame(-48, 0, 48, 44, 1, 3, T.gold1); c.frame(-46, 2, 46, 42, 1, 3, T.jade1); c.cells(-42, 32, 2, 10, 34, 3, T.jade1); [c.cells(a, b, 2, a2, b + 1, 3, T.jade1) for a, a2, b in ((-42, 14, 18), (-42, -8, 9), (10, 42, 9))]; c.frame(20, 17, 43, 28, 1, 3, T.jade1)
        for s in (-1, 1): H.box(x + s * 1.25 - .025, .2, z - .35, x + s * 1.25 + .025, 2.5, z - .30, T.gold1); H.box(x + s * 1.25 - .05, 2.5, z - .375, x + s * 1.25 + .05, 2.6, z - .275, T.gold1)
        sign(R, T, 'We have a winner', x, 2.35, z - .32, 0, 2.6, .42, None, .24, .10, both=True)
    zz = z - .30 + .06; ink = (.03, .10, .08); W = lambda t, u, v, size, mat='enamel', c=ink, **k: words(R, t, x + u, .35 + v, zz, 0, size, .006, mat, tone=c, dz=0, gives='stage', **k); W('MANDALAY BAY', -.42, .90, .12); W('Pay JOE', -.62, .50, .17); W('$4.25', .79, .47, .17, c=(.45, .02, .05)); W('four dollars and twenty-five cents', -.38, .28, .075, wide=1.3); W('The Management', .64, .26, .07, wide=.7)
    put(R, 'balloon_bunch', (x - 1.95, z - .4, 0), (x + 1.75, z - .2, 70), lo=True, cut=1); R.lamp('spot', at=(x, 5.45, z + 1.2), to=(0, -1, -.28), power=34, angle=40, blend=.8, radius=.05, color=(1, .96, .9))


def betty(R, H, T, x0=2.0, x1=3.95, z0=21.0, z1=26.0):
    """Betty's Bar: the front of a small house against the west wall, turquoise and cream with a striped awning, a lit room behind its panes"""
    teal, cream = T.teal1, T.ivory1; cy = 23.5
    with H.group('betty', cut=1, gives=1, near=2.4):      # house, awning and name go together before they fill the picture
        H.box(x0, 0, z0, x1, 3.10, z1, T.ivory); H.box(x0, 0, z0 + .1, x1 - .1, 2.75, z1 - .1, None); H.box(x0, -.05, z0 + .1, x1 - .1, 0, z1 - .1, T.black, 'full'); w = H.wall(x1, 0, cy, 90); L = 100
        w.cells(-L, 0, 0, L, 4, 1, T.black1); w.cells(-L, 4, 0, L, 34, 1, T.teal); w.cells(-L, 34, 0, L, 36, 2, T.gold1)
        for s in (-1, 1): a, b = sorted((s * 30, s * 92)); w.panel(a, 8, b, 31, [(1, 1, cream), (3, 0, None), (1, 1, T.gold1)], 1); w.cells(a, 38, -4, b, 88, 2, None); w.frame(a - 2, 36, b + 2, 90, 2, 3, T.gold1, -1); c = (a + b) // 2; [w.cells(q - 1, 38, -3, q + 1, 88, -1, T.brass1) for q in (a + 21, b - 21)]; w.cells(a, 74, -3, b, 76, -1, T.brass1)
        w.cells(-22, 0, -4, 22, 92, 2, None); p, d = doorleaves(H, T, w, 0, 1.1, 2.3, 2, .3, -4); w.frame(-25, -3, 25, 95, 3, 3, T.gold1, 0); w.cells(-22, -3, 0, 22, 0, 4, None)
        for s in (-1, 1): [w.cells(s * u - 3, 4, 0, s * u + 3, 110, 3, cream) or w.cells(s * u - 1, 8, 3, s * u + 1, 104, 4, T.gold1) for u in (97, 27)]
        # awning in stripes, its hem in scallops
        for i in range(-L, L):
            look = teal if (i // 10) % 2 == 0 else cream
            for d_ in range(0, 24): v = 116 - int(d_ * .55); w.cells(i, v - 2, d_, i + 1, v, d_ + 1, look)
            q = np.mod(i, 10) - 4.5; w.cells(i, 116 - 13 - 3 - int(4.6 - abs(q) * .8), 23, i + 1, 116 - 13, 24, look)
        H.box(x0, 3.0, z0, x1 + .05, 3.05, z1, T.gold1); H.box(x0, 3.05, z0 - .025, x1 + .10, 3.15, z1 + .025, T.teal1); H.box(x0, 3.15, z0 - .05, x1 + .125, 3.175, z1 + .05, T.gold1)
        for zz, r in ((z1, 0), (z0, 180)): f = H.wall((x0 + x1) / 2, 0, zz, r); f.panel(-36, 6, 36, 34, [(1, 1, cream), (2, 0, None), (1, 1, T.gold1), (None, 1, T.teal1)]); f.panel(-36, 40, 36, 108, [(1, 1, T.gold1), (2, 0, None), (1, 1, T.teal1)])
        # the bar inside: shelves, a counter, stools' tops
        H.box(x0, 0, z0 + .1, x0 + .45, 1.05, z1 - .1, T.mahogany1); H.box(x0, 1.05, z0 + .1, x0 + .5, 1.10, z1 - .1, T.black1); H.box(x0, 1.1, z0 + .1, x0 + .05, 2.75, z1 - .1, T.silk_sea)
        g = np.random.default_rng(8); bott = [H.look([c], rough=.1, glow=.5, vary=.02, grain=1) for c in (0xd9822b, 0x3f9a5a, 0xc23a3a, 0x3a86b4, 0xe8c25a, 0xd8d0c0)]
        for v in (1.45, 1.85, 2.2): H.box(x0 + .05, v, z0 + .2, x0 + .25, v + .025, z1 - .2, T.gold1); [H.box(x0 + .10, v + .025, zz, x0 + .15, v + .025 + .025 * int(g.integers(5, 10)), zz + .05, bott[int(g.integers(6))]) for zz in np.arange(z0 + .3, z1 - .3, .125)]
    o = (w.o + H.lo) * CELL
    for s in (-1, 1): a, b = sorted((s * 30, s * 92)); R.add('glass', quad((o[0] - .05, 38 * CELL, o[2] - a * CELL), (o[0] - .05, 38 * CELL, o[2] - b * CELL), (o[0] - .05, 88 * CELL, o[2] - b * CELL), (o[0] - .05, 88 * CELL, o[2] - a * CELL)), dens=0, gives='betty')
    words(R, "Betty's Bar", x1 + .20, 3.32, cy, 90, .52, .04, 'neon', font='marc', tone=(1., .36, .42), gives='betty'); put(R, 'bar_stool', *[(x0 + .95, zz, 90) for zz in (21.9, 22.6, 24.4, 25.1)], lo=True, cut=1, fine=1, near=3.2)
    R.add('enamel', quad(((x0 + x1) / 2 - .79, 1.11, z1 + .015), ((x0 + x1) / 2 + .79, 1.11, z1 + .015), ((x0 + x1) / 2 + .79, 2.59, z1 + .015), ((x0 + x1) / 2 - .79, 2.59, z1 + .015)), tint=(.02, .11, .11), dens=0, gives='betty')      # a painted board in the panel: it lies in the shade, and pale words on pale wood were lost
    for t, v, size in (("Betty's", 2.16, .34), ('cold beer', 1.80, .18), ('warm welcome', 1.52, .18), ('no advice', 1.24, .18)): words(R, t, (x0 + x1) / 2, v, z1 + .03, 0, size, .01, 'enamel', tone=(1, .92, .70), dz=0, wide=1.45, fat=.004, gives='betty')      # painted on the end of the house
    with H.group('betty', cut=1, gives=1): H.box(x1 + .125, 3.175, cy - 1.7, x1 + .175, 3.225, cy + 1.7, T.gold1)
    [R.lamp('area', at=(x0 + 1.1, 2.7, zz), power=4.0, size=(.8, 1.4), color=(1, .76, .48)) for zz in (22.1, 24.9)]; R.lamp('area', at=(x1 + .5, 3.5, cy), to=(1, -.35, 0), power=1.5, size=(.4, 3), color=(1, .42, .40)); [R.lamp('area', at=(x1 + .3, 2.52, zz), to=(.1, -1, 0), power=.8, size=(.05, 1.6), color=COVE) for zz in (22, 25)]


def around(R, H, T):
    """what fills the light: spots over the paths"""
    for x, z in [(15.5, z) for z in (20.6, 23.4, 26.4)] + [(6.8, 12), (23.2, 13), (6.8, 16.5), (23.2, 17)]: R.lamp('spot', at=(x, 5.5, z), power=22, angle=48, blend=.85, radius=.06, color=WARM)
