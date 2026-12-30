"""Suite 24-118 in cubes: one wall of glass over the whole boulevard, herringbone floor that carries the lights of the town into the dark, silk and ivory panels, a bed before a tall upholstered wall of walnut,
a sitting corner, desk, table and, behind a wall of its own, a bath of pale stone. The plan is the walk's; `lamp_room` are the lamps one switches on, a third by day."""
import math
import numpy as np
import carpets, masonry
import ornament as orn
from cubes_hotel import *
from cubes_seas import MATS, screen, ball

H_ = 3.6; X0, X1, Z0, Z1 = 7, 23, 7, 28; GLASS = 6.45; TOP = 3.25; LAMP = 'lamp_room'; DAYS = ('dawn', 'morning', 'noon', 'gold', 'dusk', 'night'); OPEN = 'z>18.2&x<17.4'; FIELDS = [(8.2, 8.8, 14.2, 16.4), (16.6, 8.8, 21.9, 16.4), (8.2, 19.4, 14.2, 26.6), (17.2, 20.2, 22.0, 26.6)]


def build(R):
    R.volume = (7.5, 7.4, 22.5, 27.6, 1.5, [.35, 1.1, 2.0, H_ - .35]); R.world = dict(place='guest_room', bearing=8, gain=2.6, portals=[((15, 1.85, GLASS + .10), (0, 0, 1), 15.6, 3.2)])
    R.layers = {'always': dict(spp=20), LAMP: dict(spp=24, gain=.50, share=[[-6, 1], [4, .7], [16, .52]]), **{'day_' + h: dict(spp=14, less=2, gain=1.15) for h in DAYS}}; R.cubes = True; R.even = True; R.look = f'always+{LAMP}+day_night'; R.extra['materials'] = {**{k: dict(v) for k, v in MATS.items()}, 'city_glass': dict(color=[.9, .95, .95], glass=True, metal=0, rough=.02, tint=.03, specular=.35), 'silvered': dict(color=[.60, .65, .65], rough=.03, metal=1)}
    R.extra['grade'] = {'contrast': 1.30, 'sat': 1.02, 'bloom': .08}; R.extra['deep'] = [.5, 1.8]; R.white = (1.76, 1.74, 1.80); R.cell = 60; R.coarse = dict(least={}, flat=('rugs',)); R.extra['city'] = dict(place='guest_room', bearing=8, lens=1.5, dip=2.5, bright=2.1)
    R.probes = [((12, 1.7, 14), (X0, 0, GLASS), (X1, H_, Z1)), ((19.4, 1.7, 23.4), (16.1, 0, 18.2), (X1, H_, Z1))]; R.camera = dict(roof=H_ - .02, min=[X0 + .4, Z0 + 1], max=[X1 - .4, 36], end=27.7, front=True, back=.10, walls=[X0, X1, 27.91], dist=6.8); R.signed = ['guest_corridor']; R.keep = []; R.seats = []
    R.views = dict(game=((15, 2.75, 25.5), (15, 2.0, 16.8), 46), bed=((18.6, 2.75, 21.0), (19.4, 1.6, 12.4), 46), living=((11, 2.75, 21.5), (11, 1.8, 13), 46), bath=((19.0, 2.75, 31.6), (19.2, 1.8, 23), 46), dine=((11.4, 2.75, 31.6), (11.4, 1.8, 23), 46), window=((15, 1.7, 13), (15, 1.8, 6), 60), plan=((15, 25, 17), (15, 0, 16.9), 58))
    H = R.hall = masonry.Hall((5.5, -.2, 5.5), (24.5, 4.8, 30.0)); H.seeds = [(15, 1.5, 17)]; T = suite(H); H.fields[''] = {'cut': 0}
    H.carve((X0, 0, GLASS), (X1, H_, Z1), T.ivory); H.carve((14, 0, Z1), (17, 2.8, 29), T.ivory)
    glazing(R, H, T); walls(R, H, T); ceiling(R, H, T); ground(R, H, T); media(R, H, T); headboard(R, H, T); wardrobe(R, H, T, H.group('wardrobe', gives=1, cut=1)); bath(R, H, T); furnish(R); bounce(R); lintel(R, X0 - .2, X1 + .2, H_, 27.44)


def glazing(R, H, T):
    """the wall of glass: bronze posts every two metres on a sill of marble with a gilt grille, velvet and sheers at both ends under a board"""
    B = T.bronze1; w = H.wall(X0, 0, GLASS, 0); w.box(0, .15, -.6, 16, H_ - .05, 0, None); n = q_(16.); v0, v1 = q_(.15), q_(H_ - .05); H.box(X0, 0, GLASS - .1, X1, .15, 7.0, T.white1); H.box(X0, .15, GLASS - .05, X1, .20, 7.025, T.white_stone); H.box(X0, .20, 6.60, X1, .225, 6.95, T.black1)
    for i in range(0, n, 4): w.cells(i, 8, 7, i + 2, 9, 19, T.gold1)
    s = H.wall(X0, 0, 7.0, 0); s.cells(0, 0, 0, n, 3, 1, T.brown1); s.cells(0, 4, 0, n, 5, 1, gilt(T))
    for i in range(7): c = min(n - 1, max(1, round(n * i / 6))); w.cells(c - 1, v0, -3, c + 1, v1, 2, B)
    w.cells(0, v0, -3, n, v0 + 3, 2, B); w.cells(0, v1 - 3, -3, n, v1, 2, B); z = GLASS - .02; R.add('city_glass', quad((X0, .15, z), (X1, .15, z), (X1, H_ - .05, z), (X0, H_ - .05, z)), dens=0)
    b = H.wall(X0, 0, 7.05, 0); b.cells(0, q_(3.45), 0, n, q_(H_), 3, T.white1); b.cells(0, q_(3.45), 3, n, q_(3.45) + 1, 4, gilt(T))
    c = H.wall(X0, 0, 6.78, 0)
    drape = H.look([0x3f9294], rough=.9, vary=.10, grain=1)
    with H.group('drapes', dear=.5, cut=0): curtain(H, drape, c, .02, 1.25, .23, 3.5, .02, 1, 1.25, .15, .5, .06); curtain(H, drape, c, 14.75, 15.98, .23, 3.5, .02, -1, 1.25, .15, .5, .06)
    # what the town and its sky send in, hour by hour: by night violet from the pyramid's side, amber from the towers over the Strip
    for h, *two in (('dawn', (30, (1., .74, .62)), (26, (.80, .84, 1.))), ('morning', (62, (1., .95, .88)), (62, (.94, .97, 1.))), ('noon', (76, (.96, .98, 1.)), (76, (.96, .98, 1.))), ('gold', (62, (1., .74, .46)), (46, (1., .82, .62))), ('dusk', (22, (1., .52, .50)), (20, (.58, .56, 1.))), ('night', (10, (.56, .50, 1.)), (11, (1., .60, .40)))):
        for x, (p, c) in zip((11.2, 18.8), two): R.lamp('area', layer='day_' + h, at=(x, 1.7, 6.72), to=(0, -.18, 1), power=p, size=(7.2, 3.0), color=c)
    R.lamp('area', layer=LAMP, at=(15, 3.43, 7.10), to=(0, -1, -.1), power=6, size=(15.5, .05), color=WARM)


def walls(R, H, T):
    W = H.wall(X0, 0, Z1, 90); E = H.wall(X1, 0, 7, -90); run(H, T, W, 21, [(28 - 25.7, 28 - 20.3), (28 - 19.3, 28 - 17.1)], TOP); run(H, T, E, 11, [(2.2, 7.6)], TOP)
    # behind the table: walnut staves under a gilt frame
    a, b = q_(28 - 25.65), q_(28 - 20.35); W.panel(a, 0, b, q_(TOP) + 4, [(1, 3, gilt(T)), (5, 2, T.walnut1), (1, 3, gilt(T)), (None, 0, T.walnut1)]); [W.cells(c, 7, 0, c + 2, q_(TOP) - 3, 1, T.leaf_wood1) for c in range(a + 9, b - 8, 4)]
    # the wall in front, flat, as the mirror over the basins shows it
    flat(H, T, H.wall(14, 0, Z1, 180), 7, TOP); s = H.wall(X1, 0, Z1, 180); k = q_(6.); [s.cells(0, a, -1, k, b, 0, look) for a, b, look in ((0, 6, T.brown1), (6, 27, T.green1), (27, 28, gilt(T)), (28, 116, T.white_stone), (116, 117, gilt(T)))]; s.cells(q_(1.6), 44, -1, q_(4.4), 108, 0, gilt(T)); s.cells(q_(1.6) + 2, 46, -1, q_(4.4) - 2, 106, 0, T.teal_velvet); s.cells(q_(1.6) + 8, 52, -1, q_(4.4) - 8, 100, 0, T.silk)
    d = H.wall(17, 0, 29, 180); w = d; d.box(.9, 0, -.05, 2.1, 2.25, 0, None); d.panel(q_(.85), 0, q_(2.15), q_(2.3), [(3, 2, T.white1), (1, 2, gilt(T)), (None, -1, T.walnut1)])
    for w, L in (('w', 21), ('e', 21)): crown(H, T, W if w == 'w' else E, 0, L, H_)


def ceiling(R, H, T):
    with H.group('ceiling', cut=0):
        for i, q in enumerate(FIELDS):
            (x0, z0, x1, z1, y), (a, b) = tray(H, T, q, H_, .85); A0, B0, A1, B1 = q; cx, cz = (A0 + A1) / 2, (B0 + B1) / 2
            for p, to, L in (((cx, B0 + a), (0, .75, .35), A1 - A0 - .8), ((cx, B1 - a), (0, .75, -.35), A1 - A0 - .8), ((A0 + a, cz), (.35, .75, 0), B1 - B0 - .8), ((A1 - a, cz), (-.35, .75, 0), B1 - B0 - .8)): R.lamp('area', layer=LAMP, at=(p[0], H_ + b, p[1]), to=to, power=.85 * L, size=(L, .05), color=COVE if i < 3 else (1, .92, .80))
            if i < 3:
                with H.group(f'lustre{i}', dear=.5, light=0, cut=0): lustre(H, T, s5(cx), y, s5(cz), .45, .75)
                R.lamp('area', layer=LAMP, at=(cx, y - 1.05, cz), power=15, size=(.9, .9), color=WARM); [R.lamp('area', layer=LAMP, at=(cx + e * .54, y - .55, cz), to=(e, .4, 0), power=1.6, size=(.8, .4), color=COVE) for e in (-1, 1)]
        for x, z in ((15.4, 9.6), (15.4, 13.2), (15.4, 17.0), (15.4, 20.8), (15.4, 24.6), (9.2, 17.9), (12.6, 17.9), (18.6, 17.2)): spot(R, H, T, x, z, 6.5)


def bounce(R):
    """what floor, linen and marble send up again: the draft of a bake loses most of it, and the ceiling between the fields would be grey"""
    for x, z, w, d, p in ((11, 17.5, 6, 7, 30), (11, 25, 6, 4, 18), (15.4, 11, 2, 7, 12), (19.5, 25.5, 5, 4, 16), (19.5, 15.6, 5, 2.4, 14)): R.lamp('area', layer=LAMP, at=(x, .95, z), to=(0, 1, 0), power=p, size=(w, d), color=WARM)


def spot(R, H, T, x, z, power, y=H_, color=WARM, angle=66):
    """a sunk lamp in a gilt ring"""
    lamp(H, T, x, y, z); R.lamp('spot', layer=LAMP, at=(x, y - .02, z), power=power, angle=angle, blend=.8, radius=.05, color=color)


OAK = (0x86603f, 0x684529, 0x9a7049, 0x2f1d13)


def herringbone(n, m, a=4, L=20):
    """boards of oak laid like the bones of a fish, one cell a joint -> 0 1 2 three boards, 3 the joints; a cells wide, L long"""
    i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); u, v = i + j, i - j; P = 2 * L; k = np.floor_divide(v, a); s = np.mod(u - k * a, P); across = s < L; b = np.where(across, k, np.floor_divide(u, a)); t = np.where(across, np.floor_divide(u - k * a, P), np.floor_divide(v - np.floor_divide(u, a) * a, P)); out = (np.abs(np.sin(b * 12.9898 + t * 78.233 + across * 37.7)) * 43758.5453 % 1 * 3).astype(int)
    edge = lambda f: (f != np.roll(f, 1, 0)); out[(np.where(across, np.mod(v, a), np.mod(u, a)) == 0)] = 3; return out


def ground(R, H, T):
    n, m = q_(16.1), q_(22.1); x0, z0 = X0 - .05, 6.95; X, Z = np.meshgrid(x0 + (np.arange(n) + .5) * .025, z0 + (np.arange(m) + .5) * .025, indexing='ij'); door = (X > 14) & (X < 17) & (Z >= 28) & (Z < 29); room = (X > X0) & (X < X1) & (Z > 7) & (Z < 28) | door; wet = (X > 16) & (Z > 18.0) & (Z < 28); i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij')
    oak = [H.look([c], rough=.24, vary=.10, coat=.5, grain=1) for c in OAK]; wood = room & ~wet
    with H.group('floor', mirror=.20, cut=0): F = herringbone(n, m); e = carpets.edge(wood); F[(e >= 8) & (e < 10)] = 3; F[e < 8] = 0; pave(H, F, oak, x0, z0, wood, -.05, 1, 2)
    with H.group('floor_bath', mirror=.30, cut=0):
        G = np.zeros((n, m), int); e = carpets.edge(wet & room); a, b = np.mod(i - 40, 32), np.mod(j - 40, 32); G[(np.minimum(a, 32 - a) + np.minimum(b, 32 - b)) < 6] = 1; G[(e >= 8) & (e < 14)] = 1; G[(e == 7) | (e == 14)] = 2; pave(H, G, [T.white_stone1, T.black1, T.gold1], x0, z0, wet & room, -.05, 1, 2)
    with H.group('rugs', cut=0, mirror=0):
        for (cx, cz, w, d), tones, kind in (((10.1, 12.2, 5.6, 4.6), (0x31505a, 0x223c46, 0x3f646c, 0xb39458, 0xb9786a, 0xe2d6bc, 0x7da39a, 0x86703f), 0), ((19.7, 11.9, 4.0, 5.4), (0xcdbfa4, 0xb9a98c, 0xd8ccb4, 0xa98a54, 0x8f9f96, 0xf0e8d8, 0x6f8a86, 0x96824f), 1), ((10.8, 22.8, 4.4, 4.0), HUSH, 0), ((15.4, 13.2, 2.4, 1.9), HUSH, 1), ((14.9, 22.3, 2.2, 9.2), HUSH, 0), ((18.7, 24.3, 1.9, 1.0), (0xe8e2d4, 0xd9d0be, 0xf2ede2, 0xb39458, 0x7da39a, 0xffffff, 0x5f8a86, 0x86703f), 1)):
            a, b = q_(w), q_(d); I, J = np.meshgrid(np.arange(a), np.arange(b), indexing='ij'); mask = np.ones((a, b), bool); F = hush(a, b, 32 - a // 2, 32 - b // 2) if not kind else trellis(a, b, 6 - a // 2, 6 - b // 2, 24); F = braid(F, carpets.edge(mask), I, J); pave(H, F, wool(H, *tones), s5(cx - w / 2), s5(cz - d / 2), mask, 0, 1, 1)


def cabinet(H, T, w, u0, u1, h, d, doors=3, top=None, foot=3):
    """a low cupboard of walnut with gilt lines on its doors, a stone top, brass knobs"""
    a, b, v, e = q_(u0), q_(u1), q_(h), q_(d); w.cells(a + 1, 0, 0, b - 1, foot, e - 2, T.bronze1); w.cells(a, foot, 0, b, v - 2, e, T.walnut1); w.cells(a - 1, v - 2, 0, b + 1, v, e + 1, top or T.white_stone1); w.cells(a, foot, e, b, foot + 1, e + 1, T.brass1)
    for i in range(doors): p, q = a + round((b - a) * i / doors), a + round((b - a) * (i + 1) / doors); w.cells(p, foot, e - 1, p + 1, v - 2, e, None) if i else None; w.panel(p + 3, foot + 3, q - 3, v - 4, [(1, 1, gilt(T)), (1, 0, T.walnut1), (None, 0, T.leaf_wood1)], e); w.cells(q - 6, (foot + v) // 2, e, q - 5, (foot + v) // 2 + 2, e + 2, T.brass1)


def media(R, H, T):
    """the television on its long cupboard, its back to the town and low enough to see over"""
    with H.group('media', gives=1, cut=1): w = H.wall(7.95, 0, 9.42, 0); cabinet(H, T, w, 0, 3.7, .525, .5, 4); H.box(8.95, .525, 9.62, 10.65, .60, 9.80, T.bronze1); H.box(9.05, .60, 9.65, 10.55, 1.425, 9.725, T.plain_black1); f = H.wall(9.05, .60, 9.725, 0); f.frame(0, 0, 60, 33, 1, 1, T.bronze1)
    w, h, z = 1.44, .765, 9.735; y = .60 + .4125; R.add('screen', quad((9.8 - w / 2, y - h / 2, z), (9.8 + w / 2, y - h / 2, z), (9.8 + w / 2, y + h / 2, z), (9.8 - w / 2, y + h / 2, z), uv=((0, 0), (1, 0), (1, -1), (0, -1))), dens=0, live='screen:promo_sea', gives='media', cut=0); R.lamp('area', at=(9.8, y, z + .03), to=(0, 0, 1), power=1.4, size=(w, h), color=(.72, .86, 1))


def headboard(R, H, T):
    """behind the bed: walnut with fields of buttoned velvet, a gilt sunrise in the middle, light behind the upper edge"""
    w = H.wall(X1, 0, 9.25, -90); n = q_(5.3); v = q_(2.45); w.cells(0, 0, 0, n, v, 3, T.walnut1); w.cells(0, 0, 3, n, 4, 4, T.brown1); w.frame(0, 4, n, v, 1, 4, gilt(T)); k = 7
    for i in range(k):
        a, b = round((n - 8) * i / k) + 5, round((n - 8) * (i + 1) / k) + 3
        for c in range(3):
            y0, y1 = 24 + 23 * c, 24 + 23 * c + 21; w.cells(a, y0, 3, b, y1, 5, T.teal_velvet); w.cells(a + 1, y0 + 1, 5, b - 1, y1 - 1, 6, T.teal_velvet); w.cells((a + b) // 2, (y0 + y1) // 2, 5, (a + b) // 2 + 1, (y0 + y1) // 2 + 1, 6, T.gold1)
    R.lamp('area', layer=LAMP, at=(X1 - .06, 2.48, 11.9), to=(-.2, 1, 0), power=4.5, size=(.05, 5.1), color=WARM)
    for z in (9.75, 14.05): u = z - 9.25; [R.lamp('area', layer=LAMP, at=(X1 - .20, 1.7, z), to=(-1, 0, 0), power=.8, size=(.2, .4), color=GLOW)]
    # the bench at the foot
    H.box(19.95, .30, 11.2, 20.35, .325, 12.6, T.gold1); H.box(19.95, .325, 11.2, 20.35, .475, 12.6, T.velvet); [H.box(a, 0, c, a + .05, .30, c + .05, T.gold1) for a in (19.975, 20.275) for c in (11.25, 12.5)]


def wardrobe(R, H, T, own):
    """walnut along the west wall: two doors with gilt panels, between them robes, a suit and the safe in lamplight"""
    with own:
        w = H.wall(X0, 0, 19.2, 90); G = gilt(T); w.box(0, 0, 0, 2.0, 2.6, .60, T.walnut); w.cells(0, 0, 24, 80, 4, 25, T.brown1); w.cells(-1, 104, 0, 81, 106, 26, T.white1); w.cells(-1, 106, 0, 81, 107, 27, G); w.cells(26, 5, 3, 54, 100, 24, None); w.cells(26, 5, 3, 54, 100, 4, T.leaf_wood1); w.cells(26, 90, 13, 54, 91, 14, T.brass1); w.cells(26, 28, 3, 54, 29, 23, T.leaf_wood1)
        for a, b in ((0, 26), (54, 80)): w.panel(a + 3, 8, b - 3, 40, [(1, 1, G), (1, 0, T.walnut1), (None, 0, T.leaf_wood1)], 24); w.panel(a + 3, 44, b - 3, 100, [(1, 1, G), (1, 0, T.walnut1), (None, 0, T.leaf_wood1)], 24); c = b - 2 if a == 0 else a + 1; w.cells(c, 38, 24, c + 1, 52, 26, T.brass1)
        navy = H.look([0x27344a], rough=.9, vary=.06, grain=1)
        for a, look, low in ((28, T.linen1, 42), (34, T.linen1, 42), (40, navy, 46), (45, T.velvet1, 46), (49, navy, 46)): w.cells(a, low, 7, a + 4, 84, 20, look); w.cells(a + 1, 84, 9, a + 3, 87, 18, look); w.cells(a + 1, 87, 13, a + 2, 90, 14, T.brass1); w.cells(a + 1, low + 2, 20, a + 3, 82, 21, look)
        w.cells(33, 5, 8, 49, 18, 22, T.bronze1); w.cells(35, 7, 22, 47, 16, 23, T.plain_black1); w.cells(44, 11, 23, 45, 13, 24, T.led); R.lamp('area', layer=LAMP, at=(X0 + .45, 2.46, 18.2), to=(-.2, -1, 0), power=3.2, size=(.1, .6), color=WARM); spot(R, H, T, 8.3, 18.2, 6)


def bath(R, H, T):
    """pale stone behind a wall of its own: vanity with two bowls under a wide mirror, a bath standing free, a shower, bamboo behind reeded glass"""
    S = T.white_stone1; G = gilt(T); c = (1, .93, .82); mosaic = H.look([0x8fb6ae, 0x6f9a94, 0xb9d2ca, 0x4f7f7c], lambda i, j, k: (np.abs(np.sin(((i + k) // 3) * 12.98 + (j // 3) * 78.2) * 4375.5) % 1 * 4).astype(int), rough=.15, vary=.04, coat=.6, grain=1)
    with H.group('wall_bath', gives=1, cut=1, hide=OPEN):
        H.box(16, 0, 18.0, 22, H_, 18.2, T.ivory); run(H, T, H.wall(22, 0, 18.0, 180), 6, [], TOP); w = H.wall(16, 0, 18.2, 0); n = q_(6.); w.cells(0, 0, 0, n, q_(H_), 1, T.white_stone); w.cells(0, 6, 1, n, 27, 2, T.green1); w.cells(0, 27, 1, n, 28, 3, G); w.cells(0, 28, 1, n, 34, 2, mosaic); w.cells(0, 34, 1, n, 35, 3, G); w.cells(0, 0, 1, n, 5, 2, T.brown1); crown(H, T, w, 0, 6, H_); m0, m1 = q_(1.55), q_(5.45); w.panel(m0 - 3, 47, m1 + 3, 112, [(1, 3, G), (2, 2, T.white1), (1, 2, G), (None, 1, T.plain_black1)]); w.cells(m0 + 2, 113, 1, m1 - 2, 114, 3, T.glow1)
        e = H.wall(22, 0, 18.2, 90); f = H.wall(16, 0, 18.0, -90); [g.panel(0, 0, 8, q_(2.9), [(1, 1, G), (None, 0, T.white1)]) for g in (e, f)]
    x0, x1, y0, y1, z = 16 + (m0 + 1) * CELL, 16 + (m1 - 1) * CELL, 1.20, 2.775, 18.262; R.add('silvered', quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), c_=(.86, .88, .88)), dens=0, gives='wall_bath', cut=0, hide=OPEN); R.lamp('area', layer=LAMP, at=(19.5, 2.82, 18.34), to=(0, -.5, 1), power=9, size=(3.6, .06), color=c); R.lamp('area', layer=LAMP, at=(19.5, 2.90, 18.42), to=(0, 1, -.15), power=5, size=(3.6, .06), color=c); R.lamp('area', layer=LAMP, at=(22.8, 2.90, 23), to=(.15, 1, 0), power=5, size=(.06, 8), color=c)
    v = H.wall(17.4, 0, 18.2, 0); cabinet(H, T, v, 0, 4.2, .875, .60, 6, T.white_stone1, 5); v.cells(0, 35, 1, 168, 40, 2, T.white_stone1)
    for a in (42, 126):
        q = v.o * CELL + H.lo * CELL; cx, cz = 17.4 + a * CELL, 18.55; H.shape_(cx - .30, .875, cz - .20, cx + .30, 1.0, cz + .20, T.white1, lambda X, Y, Z, cx=cx, cz=cz: (lambda r: (r < .55 + .45 * np.clip((Y - .875) / .10, 0, 1)) & ((r > .82) | (Y < .90)))(np.hypot((X - cx) / .29, (Z - cz) / .19))); v.cells(a - 1, 35, 3, a + 1, 45, 5, T.gold1); v.cells(a - 1, 44, 5, a + 1, 45, 10, T.gold1); [v.cells(a + s - 1, 35, 3, a + s + 1, 38, 5, T.gold1) for s in (-6, 6)]
    for a, k in ((78, 5), (90, 3)): [v.cells(a - 5, 35 + 3 * i, 8, a + 5, 37 + 3 * i, 20, (T.linen1, T.towel)[i % 2]) for i in range(k)]
    # the bath on a step of dark marble, its tap from the floor, a duck
    H.box(17.6, 0, 21.9, 19.8, .05, 23.3, T.black1); H.ring((17.6, 21.9, 19.8, 23.3), .025, .05, .025, T.gold1); cx, cz = 18.7, 22.6; L, D, h = .90, .45, .65; rim = lambda Y: 1 - .16 * (1 - np.clip((Y - .05) / .6, 0, 1)) ** 1.6
    r = lambda X, Y, Z, e=0: (np.abs((X - cx) / (L * rim(Y) - e)) ** 2.8 + np.abs((Z - cz) / (D * rim(Y) - e)) ** 2.8) < 1; H.shape_(cx - L - .05, .05, cz - D - .05, cx + L + .05, .70, cz + D + .05, T.porcelain, lambda X, Y, Z: r(X, Y, Z) & (~r(X, Y, Z, .06) | (Y < .15))); H.shape_(cx - L - .1, .675, cz - D - .1, cx + L + .1, .70, cz + D + .1, T.porcelain, lambda X, Y, Z: r(X, Y, Z, -.035) & ~r(X, Y, Z, .07))
    pts = [(cx + (L - .05) * math.copysign(abs(math.cos(t)) ** (2 / 2.8), math.cos(t)), .56, cz - (D - .05) * math.copysign(abs(math.sin(t)) ** (2 / 2.8), math.sin(t))) for t in np.linspace(0, 2 * math.pi, 48, endpoint=False)]; R.add('p_dglass', Geo(pts, [tuple(range(48))], c=(.30, .56, .56)), dens=0)
    duck = H.look([0xf2c230], rough=.4, vary=.03, grain=1); beak = H.look([0xe0662a], rough=.4, vary=0, grain=1); a, b = 19.1, 22.7; ball(H, (a, .61, b), (.085, .06, .06), duck); ball(H, (a - .05, .70, b), (.045, .045, .045), duck); H.box(a - .125, .6875, b - .025, a - .0875, .7125, b + .025, beak)
    H.box(18.675, .05, 21.99, 18.725, 1.05, 22.04, T.gold1); H.box(18.675, 1.0, 21.99, 18.725, 1.05, 22.25, T.gold1); H.box(18.6, .85, 22.0, 18.8, .875, 22.03, T.gold1)
    # the shower
    with H.group('shower', gives=1, cut=1):
        w = H.wall(21.4, 0, 20.9, 0); H.box(21.4, 0, 20.8, X1, 2.5, 20.9, S); w.panel(3, 8, 61, 96, [(1, 1, G), (None, 0, mosaic)]); w.cells(36, 40, 0, 38, 90, 2, T.gold1); w.cells(33, 88, 2, 41, 90, 14, T.gold1); w.cells(34, 40, 0, 40, 43, 3, T.gold1); H.box(21.4, 2.5, 20.775, X1, 2.525, 20.925, G)
        H.box(21.4, 0, 20.9, X1, .05, 22.4, T.white_stone1); H.box(21.4, 2.075, 20.9, 21.45, 2.1, 22.4, T.gold1)
    R.add('glass', quad((21.425, .05, 22.35), (21.425, .05, 20.9), (21.425, 2.075, 20.9), (21.425, 2.075, 22.35)), dens=0, gives='shower', cut=0)
    # the outer wall, the stone band at both sides
    e = H.wall(X1, 0, 18, -90); n = q_(10.); e.cells(0, 0, 0, n, q_(H_) - 13, 1, T.white_stone); e.cells(0, 6, 1, n, 27, 2, T.green1); e.cells(0, 27, 1, n, 28, 3, G); e.cells(0, 28, 1, n, 34, 2, mosaic); e.cells(0, 34, 1, n, 35, 3, G); e.cells(0, 0, 1, n, 6, 2, T.brown1); e.cells(0, 116, 1, n, 117, 2, G); crown(H, T, e, 0, 10, H_)
    e.cells(q_(5.8), 70, 1, q_(7.4), 74, 2, T.walnut1)
    e.panel(q_(5.8), 80, q_(7.4), 108, [(1, 3, G), (2, 2, T.white1), (None, 1, mosaic)])      # a picture of small stones over the towels
    for u, look in ((6.0, T.linen1), (6.5, T.linen1), (7.0, T.towel)): a = q_(u); e.cells(a, 69, 2, a + 2, 72, 5, T.gold1); e.cells(a - 5, 24, 2, a + 7, 70, 5, look); e.cells(a - 3, 26, 5, a + 5, 68, 7, look); e.cells(a - 4, 44, 5, a + 6, 46, 8, T.linen1)
    # glass without a frame towards the way in
    for k, (a, b) in enumerate(((20.1, 21.4), (22.2, 23.6), (24.4, 26.0))):
        with H.group(f'pane{k}', gives=1, cut=1): H.box(16.05, 0, a, 16.15, .10, b, T.brown1); H.box(16.075, .10, a, 16.125, .15, b, T.gold1)
        R.add('glass', quad((16.1, .15, b), (16.1, .15, a), (16.1, 2.1, a), (16.1, 2.1, b)), dens=0, gives=f'pane{k}', cut=0)
    for x, z, p in ((18.45, 18.75, 6), (20.55, 18.75, 6), (22.4, 19.4, 6), (22.2, 21.6, 7), (16.9, 27.2, 5), (22.4, 24.6, 6), (16.9, 21.4, 5)): spot(R, H, T, x, z, p, color=c, angle=62)
    with H.group('lustre3', dear=.5, light=0, cut=0): lustre(H, T, 19.6, H_ + .85, 23.4, .45, .75)
    R.lamp('area', layer=LAMP, at=(19.6, H_ - .2, 23.4), power=22, size=(.9, .9), color=c)


def furnish(R):
    def put(name, *spots, cut=None, **k):
        R.thing(name, **k, **({} if cut is None else {'cut': cut}))
        for q in spots: x, z, r, s, y = (*q, *(0, 1, 0)[len(q) - 2:]); R.put(name, x, z, r, s, y)
    reading = lambda x, z, y=1.44, p=1.0: (R.lamp('point', layer=LAMP, at=(x, y, z), power=p, radius=.12, color=GLOW), R.lamp('spot', layer=LAMP, at=(x, y + .2, z), to=(0, 1, 0), power=1.2 * p, angle=110, radius=.1, color=GLOW))
    put('bed_king', (21.78, 11.9, -90), dear=1); put('nightstand', (22.62, 10.25, -90), (22.62, 13.55, -90)); [reading(22.55, z, 1.0, .8) for z in (10.25, 13.55)]; put('open_case', (19.9, 15.1, -18)); put('painting_2', (22.97, 15.75, -90, 1.0, 1.72))
    put('sofa_2', (10, 14.2, 180)); put('lounge_chair', (7.95, 12.0, 78), (12.35, 12.35, -78), (12.6, 26.6, -150)); put('desk_chair', (16.6, 13.75, 200)); put('coffee_table_round', (10, 12.3, 0, 1.1)); put('drinks_tray', (9.8, 12.2, 20, .9, .58)); put('card_hand', (10.25, 12.5, 40, 1.1, .585)); put('orchid_bowl', (11.3, 9.66, 0, .8, .525), (20.95, 18.5, 0, .7, .875), (21.9, 27.1, 40), (17.6, 27.1))
    put('minibar_fridge', (12.5, 9.55)); put('telescope', (16.9, 8.4, 180)); put('writing_desk', (15.5, 12.45, 0, 1.1)); reading(15.0, 12.45, 1.25, .5); put('kentia_brass', (13.1, 16.0, 20, .62), (8.4, 27.2, 60, .72), dear=1); put('side_table', (7.5, 13.4)); put('candle_trio', (7.5, 13.4, 0, .8, .55), (21.1, 24.4, 0, 1.0)); R.lamp('point', at=(21.1, .4, 24.4), power=.1, radius=.05, color=(1, .6, .3))
    put('painting_1', (7.03, 14.6, 90, 1.0, 1.72)); put('floor_lamp', (7.6, 15.9)); reading(7.6, 15.9); put('dining_table', (10.8, 22.8)); put('dining_chair', *[(10.8 + .95 * math.sin(a), 22.8 + .95 * math.cos(a), math.degrees(a) + 180) for a in (math.radians(q) for q in (0, 90, 180, 270))]); put('flower_urn', (10.8, 22.8, 0, .32, .81)); put('dome_cart', (11.8, 18.4, 0, .95))
    put('balloon_bunch', (13, 20.9)); put('suitcase_trolley', (7.5, 20.0, 80)); put('suitcase_leather', (7.5, 20.75, 95)); put('giant_lamp', (7.75, 25.95, 0, .72)); reading(7.75, 25.95, 1.45, 1.8); put('side_table', (13.4, 27.2)); put('towel_swan', (21.6, 11.9, -90, 1.2, .70))
