"""A trade fair in cubes: stands with something to see on each of them, a keynote stage, a robot, roll-up banners, a prize wheel, a rack of badges, a ceiling of beams that moves in waves, a stair to more halls.
Used by rooms/convention_center.py; the pieces are written so that other halls can take them."""
import math
import numpy as np
from shapes import quad, letters, at, lathe
from classic import lin
from cubes_shops import *
from cubes_seas import dots, ball, drum, rope
from cubes_modern import flatwords, tray

PILE = dict(p_indigo=[0x232a63, 0x27306d, 0x1f2558], p_deep=[0x171b45, 0x1a1f4d], p_blue=[0x3a5cc0, 0x3454b4], p_violet=[0x55318c, 0x4d2c80], p_teal=[0x167078, 0x14666e], p_gold=[0xd59b34, 0xc98f2c])
VINYL = dict(v_pink=0xff4f7a, v_yellow=0xffd02a, v_teal=0x2fd0c8, v_violet=0x8a6aff, v_orange=0xff8a3a, v_white=0xf6f6f2)
GLOWS = dict(g_mint=0x6affb0, g_lilac=0xc89aff, g_aqua=0x9afff2, g_cyan=0x7de8f8, g_peach=0xffb868, g_sun=0xffd98a, g_pink=0xff5ab8, g_red=0xff5a5a, g_white=0xf2f6ff)


def fair(H):
    T = shops(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    for i, (n, c) in enumerate(PILE.items()): one(n, c, speck([3, 2, 1][:len(c)], 700 + i, 2), rough=.95, vary=.06, tilt=.1)
    for n, c in VINYL.items(): one(n, [c], rough=.38, vary=.03)
    for n, c in GLOWS.items(): one(n, [c], rough=.4, glow=2.0, vary=0)
    one('oakbeam', [0xc9955c, 0xd3a068, 0xbf8a52], lambda i, j, k: np.clip(1.5 + 1.2 * noise(i * .06, j * .8, k * .8, 711) + .5 * noise(i * .2, j * 2.0, k * 2.0, 712), 0, 2.99) // 1, rough=.5, vary=.05); one('night', [0x141a34, 0x181f3e], speck([2, 1], 713, 3), rough=.5, vary=.05); one('stagefloor', [0x17131f, 0x1c1826], speck([2, 1], 714, 4), rough=.12, vary=.05)
    one('panelwhite', [0xf0eee8, 0xe8e6e0], speck([4, 1], 715, 5), rough=.42, vary=.03); one('velvet', [0x47318e, 0x503a9b], speck([2, 1], 716, 2), rough=.9, vary=.08); one('pig', [0xf08aa0, 0xf49bae], speck([3, 1], 717, 2), rough=.28, vary=.05); one('kraft', [0xc89a5c, 0xbf9052], speck([2, 1], 718, 3), rough=.9, vary=.06); return T


# ── letters that fit ──
def fit(R, t, x, y, z, r, size, wide, depth=.025, font='figb', mat='enamel', c=0xffffff, lamp='lamp_room', **k):
    """a line of raised letters, its middle at x, y, z, made smaller where it would be wider than `wide`; glow_* burns with its lamp"""
    glow = mat.startswith('glow'); g = letters(t, size, depth, font, res=2, faces='front' if glow else 'all'); w = np.ptp(g.v[:, 0]) if len(g.v) else 0; s = min(1, wide / max(w, 1e-6)); g = letters(t, size * s, depth, font, res=2, faces='front' if glow else 'all') if s < 1 else g; h = size * s; y0 = y - h / 2
    R.add(mat, at(g if glow and c is None else g.tint(lin(c)), x, y0, z, r), dens=0, mirror=1 if glow and 'gives' not in k else 0, **({'lamp': lamp} if glow else {}), **k); return h


def lines(R, rows, x, y, z, r, wide, gap=.4, **k):
    """lines of letters one under the other from the top y: (text, size, colour)"""
    for t, s, c in rows: h = fit(R, t, x, y - s / 2, z, r, s, wide, c=c, **k); y -= max(h, s * .7) * (1 + gap)
    return y


# ── the ceiling ──
def wave(R, H, T, q, y, deep=(.35, 1.0), pitch=.70, look=None, seed=0):
    """beams of oak from wall to wall, their lower edge on a surface that moves in long waves; y: the slab over them"""
    x0, z0, x1, z1 = q; look = look or T.oakbeam; n = int((z1 - z0) / pitch); a, b = deep; mid, am = (a + b) / 2, (b - a) / 2
    with H.group('ceiling', cut=0):
        H.box(x0, y, z0, x1, y + .05, z1, T.night)
        for i in range(n): z = s5(z0 + (i + .5) * pitch); H.shape_(x0, y - b - .05, z - .05, x1, y, z + .05, look, lambda X, Y, Z: Y > y - mid - am * np.sin(X * .52 + z * .33 + seed) * np.cos(z * .21 - X * .11))
    return n


# ── a robot ──
def robot(H, T, x, y, z, glow='g_cyan1', shell=None, arm=True):
    """1.7 m tall, white, a dark face with two eyes of light, looks to the south; its waving arm is the game's"""
    S, D, G = shell or T.panelwhite1, T.c_black1, getattr(T, glow); turned(H, x, y, z, [(0, .15, (.30, .25), D), (.15, .30, .10, D), (.30, .50, (.12, .22), S), (.50, .80, (.22, .26), S), (.80, 1.0, (.26, .20), S), (1.0, 1.10, .08, D)]); H.shape_(x - .3, y + .1, z - .3, x + .3, y + .15, z + .3, G, lambda X, Y, Z: (np.hypot(X - x, Z - z) < .285))
    H.box(x - .225, y + 1.15, z - .175, x + .225, y + 1.5, z + .175, S); H.box(x - .2, y + 1.125, z - .15, x + .2, y + 1.525, z + .15, S); H.box(x - .175, y + 1.20, z + .175, x + .175, y + 1.45, z + .20, D); [H.box(x + s - .025, y + 1.30, z + .20, x + s + .025, y + 1.375, z + .225, G) for s in (-.0875, .0875)]; H.box(x - .05, y + 1.23, z + .20, x + .05, y + 1.255, z + .225, G)
    H.shape_(x - .1, y + .72, z + .2, x + .1, y + .92, z + .30, G, lambda X, Y, Z: np.hypot(X - x, Y - y - .82) < .07); H.box(x - .0125, y + 1.525, z - .0125, x + .0125, y + 1.65, z + .0125, T.steel1); H.box(x - .025, y + 1.65, z - .025, x + .025, y + 1.70, z + .025, T.g_pink1); [H.box(x + s * .25 - .025, y + 1.275, z - .05, x + s * .25 + .025, y + 1.375, z + .05, G) for s in (-1, 1)]
    if arm: H.box(x - .35, y + .85, z - .05, x - .25, y + .95, z + .05, D); H.box(x - .3625, y + .5, z - .0375, x - .2875, y + .85, z + .05, S); H.box(x - .375, y + .42, z - .05, x - .275, y + .5, z + .0625, D)


# ── stands ──
TOOTH = """
.aaa..aaa.
aaaaaaaaaa
aaaaaaaaaa
abaaaaaaaa
abaaaaaaaa
.aaaaaaaa.
.aaaaaaaa.
.aaa..aaa.
.aaa..aaa.
.aa....aa.
..a....a.."""
PEN = """
.......bb.
......bbb.
.....aab..
....aaaa..
...aaaa...
..aaaa....
.aaaa.....
.waa......
.ww.......
k........."""
COIN = """
...aaaa...
..aaaaaa..
.aaabbaaa.
.aabbbbaa.
.aabbaaaa.
.aabbbbaa.
.aaaabbaa.
.aabbbbaa.
.aaabbaaa.
..aaaaaa..
...aaaa..."""
ART.update({k: v.strip('\n').split('\n') for k, v in dict(tooth=TOOTH, pen=PEN, coin=COIN).items()})
STANDS = {'trading': dict(title='TERMINAL VELOCITY', wall='c_black1', tile='c_black', glow='g_mint', lamp=(.55, 1, .75), body='night1'), 'predictions': dict(title='THE ORACLE EXCHANGE', wall='c_plum1', tile='p_violet', glow='g_lilac', lamp=(.82, .66, 1), body='velvet1'),
          'dental': dict(title='FLOSS & FOUND', wall='c_teal1', tile='p_teal', glow='g_aqua', lamp=(.7, 1, .96), body='panelwhite1'), 'robotics': dict(title='SYNERGY.AI', wall='night1', tile='p_deep', glow='g_cyan', lamp=(.6, .9, 1), body='graphite1'),
          'swag': dict(title='BOOTH 114', wall='c_orange1', tile='c_brown', glow='g_peach', lamp=(1, .78, .5), body='c_tan1'), 'finance': dict(title='LEDGERDEMAIN LLP', wall='c_green1', tile='c_teal', glow='g_sun', lamp=(1, .88, .6), body='mahogany1')}


def stand(R, H, T, x, z, kind):
    """4.6 x 3 m: a floor of its own, a wall with what it sells, its name over it, a counter in front on the right, the exhibit on the left. The turning parts are the game's"""
    s = STANDS[kind]; W_, G, B, C = getattr(T, s['wall']), getattr(T, s['glow'] + '1'), getattr(T, s['body']), T.steelwhite1; x0, x1, z0, z1 = x - 2.3, x + 2.3, z - 1.5, z + 1.5; g = 'stand_' + kind; fz = z0 + .15; k = dict(gives=g, cut=0)
    with H.group(g, cut=1, gives=1):
        H.box(x0, 0, z0, x1, .05, z1, C); H.box(x0 + .05, .025, z0, x1 - .05, .05, z1 - .05, getattr(T, s['tile'])); H.box(x0 + .05, .0, z1 - .025, x1 - .05, .025, z1, G)
        H.box(x0, 0, z0, x1, 3.05, fz, W_); w = H.wall(x, 0, fz, 0); n = q_(2.3); w.cells(-n, 0, 0, n, 6, 1, T.c_black1); w.cells(-n, 6, 0, n, 7, 1, G)
        for e in (-1, 1):
            p, q = sorted((x + e * 2.3, x + e * 2.15)); H.box(p, 0, z0, q, 3.05, fz + .10, C); p, q = sorted((x + e * 2.3, x + e * 2.225)); H.box(p, .05, fz + .1, q, .85, z + .15, B); H.box(p, .85, fz + .1, q, .90, z + .15, C); H.box(p, .90, fz + .1, q, .925, z + .15, G)
        H.box(x0 - .05, 2.55, fz, x1 + .05, 3.10, fz + .20, T.c_black1); b = H.wall(x, 2.55, fz + .20, 0); b.frame(-n - 2, 0, n + 2, 22, 1, 1, G); H.box(x0 + .2, 2.50, fz + .05, x1 - .2, 2.55, fz + .15, T.litwhite1)
        cx, cz = s5(x + 1.2), s5(z + .95); H.box(cx - .95, .05, cz - .25, cx + .95, .10, cz + .20, T.c_black1); H.box(cx - .95, .10, cz - .25, cx + .95, .90, cz + .25, B); H.box(cx - 1.0, .90, cz - .30, cx + 1.0, .95, cz + .30, T.f_white1); f = H.wall(cx, 0, cz + .25, 0); f.frame(-34, 8, 34, 32, 1, 1, G)
        STANDS_[kind](R, H, T, x, z, w, n, k, G, (cx, cz))
    fit(R, s['title'], x, 2.825, fz + .20 + .028, 0, .30, 4.2, depth=.03, font='marc', mat='glow_letters', c=None, **k); fit(R, {'trading': 'BUY · SELL · COPE', 'predictions': 'YES · NO · A FEE', 'dental': 'SAY AAH', 'robotics': 'ASK THE ARM', 'swag': 'FREE PENS', 'finance': 'AUDITS WHILE YOU WAIT'}[kind], cx, .50, cz + .25 + .004, 0, .14, 1.5, depth=.012, c=0xfff0d0, **k)
    R.lamp('area', at=(x, 2.45, fz + .30), to=(0, -1, -.55), power=16, size=(4.0, .10), color=s['lamp']); R.lamp('spot', at=(x, 5.0, z + 1.4), to=(0, -1, -.35), power=60, angle=62, blend=.8, radius=.12, color=(1, .92, .80))


def trading_(R, H, T, x, z, w, n, k, G, c):
    # six charts of candles
    r = np.random.default_rng(11); names = ('COPE 41.20', 'HOPE 3.07', 'DGEN 777', 'BAGS 0.41', 'YOLO 12.9', 'RENT 1,850')
    for i in range(6):
        u0 = -78 + (i % 3) * 53; v0 = 40 + (1 - i // 3) * 30; w.cells(u0, v0, 0, u0 + 50, v0 + 28, 2, T.night1); w.frame(u0, v0, u0 + 50, v0 + 28, 1, 3, T.graphite1); v = 9 + 6 * r.random()
        for j in range(11): d = r.normal(.35 if i % 2 else -.1, 3.); a, b = sorted((v, v + d)); a = np.clip(round(a), 2, 18); b = max(np.clip(round(b), 3, 19), a + 1); L_ = T.g_mint1 if d > 0 else T.g_red1; u = u0 + 3 + j * 4; w.cells(u, v0 + int(a), 2, u + 2, v0 + int(b), 3, L_); w.cells(u, v0 + max(1, int(a) - 2), 2, u + 1, v0 + min(20, int(b) + 2), 3, L_); v = float(np.clip(v + d, 4, 17))
        q = (w.o + H.lo) * CELL; fit(R, names[i], q[0] + (u0 + 25) * CELL, (v0 + 24) * CELL, q[2] + .054, 0, .085, 1.0, depth=.008, c=0xd8ffe8, **k)
    # a desk with three screens, before it the case of candlesticks that never settle
    H.box(x - 1.85, .80, z - .85, x + .55, .85, z - .20, T.walnut1); [H.box(x + s - .05, .05, z - .80, x + s + .05, .80, z - .25, T.gold1) for s in (-1.75, .45)]
    for i in range(3): a = x - 1.45 + i * .80; H.box(a - .30, .95, z - .75, a + .30, 1.30, z - .70, T.c_black1); H.box(a - .275, .975, z - .70, a + .275, 1.275, z - .675, (T.g_mint1, T.g_peach1, T.g_cyan1)[i]); H.box(a - .05, .85, z - .75, a + .05, .95, z - .70, T.c_black1); H.box(a - .2, .85, z - .50, a + .2, .875, z - .35, T.graphite1)
    H.box(x - 1.70, .05, z + .80, x + .05, .90, z + 1.15, T.c_black1); H.box(x - 1.65, .78, z + 1.15, x + .0, .80, z + 1.175, G)


def predictions_(R, H, T, x, z, w, n, k, G, c):
    p = (w.o + H.lo) * CELL; y = 2.36
    for u in range(-80, 81, 10): w.cells(u, 9, 0, u + 1, 100, 1, T.velvet1)
    w.cells(-78, 38, 0, 78, 99, 2, T.c_black1); w.frame(-79, 37, 79, 100, 1, 3, T.gold1); fit(R, 'WILL IT HAPPEN?', p[0], 2.33, p[2] + .06, 0, .19, 3.6, depth=.012, c=0xd8b8ff, **k)
    for i, (a, b, c_) in enumerate((('Keynote ends on time', '3c', 0xff8a8a), ('Robot apologizes on stage', '61c', 0x7af0b0), ('Free lunch is a wrap', '97c', 0x7af0b0), ('Someone says "synergy"', '99c', 0x7af0b0), ('Your badge says Steve', '88c', 0xffd98a))):
        y = 2.08 - i * .215; w.cells(-75, q_(y) - 4, 0, 75, q_(y) + 4, 2, (T.night1, T.c_plum1)[i % 2]); fit(R, a, p[0] - .55, y, p[2] + .054, 0, .115, 2.45, depth=.008, c=0xf4ecff, **k); fit(R, b, p[0] + 1.45, y, p[2] + .054, 0, .14, .6, depth=.008, c=c_, **k)
    X, Z = x - .9, z - .15; turned(H, X, .05, Z, [(0, .06, .44, T.gold1), (.06, .16, (.42, .22), T.c_violet1), (.16, .62, (.20, .16), T.c_violet1), (.62, .76, (.16, .36), T.c_violet1), (.76, .84, .38, T.gold1)]); R.add('glass', lathe([(.38 * math.sin(a), .38 - .38 * math.cos(a)) for a in np.linspace(.02, math.pi - .02, 15)], 28).move(X, .89, Z), dens=0, **k)
    for s, L_, t in ((-1, 'c_green1', 'YES'), (1, 'c_red1', 'NO')): a = x + 1.0 + s * .42; turned(H, a, .05, z - .95, [(0, .55, (.34, .30), getattr(T, L_)), (.55, .60, .31, T.gold1), (.60, .72, (.24, .16), T.g_mint1 if s < 0 else T.g_red1)]); fit(R, t, a, .36, z - .95 + .335, 0, .16, .5, depth=.012, c=0xffffff, **k)


def dental_(R, H, T, x, z, w, n, k, G, c):
    p = (w.o + H.lo) * CELL
    for i in range(9):
        for j in range(3): art(w, 'tooth', -80 + i * 20 + (j % 2) * 10 - 0, 12 + j * 30, 0, 1, dict(a=T.c_aqua1, b=T.c_white1))
    w.cells(-66, 40, 0, 66, 96, 2, T.panelwhite1); w.frame(-67, 39, 67, 97, 1, 3, G); lines(R, [('PLAQUE IS A PROCESS', .24, 0x0f5a68), ("WESTERN HYGIENISTS' SUMMIT", .15, 0x2fa8b0), ('You said "twice a day."', .16, 0x0f5a68), ('We both know.', .16, 0x0f5a68), ('CE credit for eye contact', .13, 0xb0602a)], p[0], 2.30, p[2] + .06, 0, 3.0, depth=.012, **k)
    turned(H, x - .7, .05, z - .1, [(0, .05, .78, T.c_teal1), (.05, .15, .74, T.panelwhite1), (.15, .18, .74, G)])
    # a brush as tall as a man, a tube beside it
    X, Z = x + 1.55, z - .85; H.box(X - .075, .05, Z - .05, X + .075, 1.85, Z + .05, T.c_rose1); H.box(X - .05, .4, Z + .05, X + .05, 1.2, Z + .075, T.c_white1)
    for i in range(7): H.box(X - .075, 1.42 + i * .06, Z + .05, X + .075, 1.46 + i * .06, Z + .20, (T.c_white1, T.c_aqua1)[i % 2])
    H.shape_(X - .75, .05, Z - .1, X - .25, 1.25, Z + .15, T.c_white1, lambda X_, Y, Z_: (np.abs(X_ - X + .5) < .20) & (np.abs(Z_ - Z - .02) < .02 + .10 * np.clip((1.05 - Y) / .9 * -1 + 1, 0, 1)) & (Y < 1.05) | (np.hypot(X_ - X + .5, Z_ - Z - .02) < .06) & (Y >= 1.05)); H.box(X - .70, .45, Z + .02, X - .30, .65, Z + .10, T.c_red1, 'full')


def robotics_(R, H, T, x, z, w, n, k, G, c):
    p = (w.o + H.lo) * CELL; r = np.random.default_rng(5)
    for i in range(26):      # a drawing of conductors that turn their corners
        u, v = int(r.integers(-84, 84)), int(r.integers(12, 98)); L_ = (T.c_blue1, T.g_cyan1, T.c_violet1)[i % 3]
        for _ in range(3): a = int(r.integers(6, 18)) * (1 if r.random() < .5 else -1); u2 = int(np.clip(u + a, -86, 86)); w.cells(min(u, u2), v, 0, max(u, u2) + 1, v + 1, 1, L_); b = int(r.integers(4, 12)) * (1 if r.random() < .5 else -1); v2 = int(np.clip(v + b, 9, 99)); w.cells(u2, min(v, v2), 0, u2 + 1, max(v, v2) + 1, 1, L_); u, v = u2, v2
        w.cells(u - 1, v - 1, 0, u + 2, v + 2, 1, T.gold1)
    w.cells(-64, 46, 0, 64, 96, 2, T.c_black1); w.frame(-65, 45, 65, 97, 1, 3, G); lines(R, [('We replaced the demo', .19, 0xffffff), ('with a demo of the demo', .17, 0x7de8f8), ('HALLUCINATION-FREE*', .22, 0xffd45a), ('*this claim was generated', .10, 0xc8c0f0)], p[0], 2.29, p[2] + .06, 0, 2.9, depth=.012, **k)
    robot(H, T, s5(x + 1.15), .05, s5(z - .35), 'g_pink1'); turned(H, x - .8, .05, z - .2, [(0, .05, .56, T.c_black1), (.05, .30, (.50, .40), T.c_orange1), (.30, .33, .40, T.c_black1)]); H.box(x - 1.3, .05, z + .85, x - .3, .60, z + 1.2, T.graphite1); H.box(x - 1.3, .60, z + .85, x - .3, .625, z + 1.2, T.c_orange1); [H.box(x - 1.2 + i * .3, .625, z + .92, x - 1.05 + i * .3, .775, z + 1.07, (T.g_cyan1, T.c_white1, T.g_pink1)[i]) for i in range(3)]


def swag_(R, H, T, x, z, w, n, k, G, c):
    p = (w.o + H.lo) * CELL; [w.cells(-88, 8 + i * 9, 0, 88, 12 + i * 9, 1, T.c_yellow1) for i in range(11)]; w.cells(-62, 60, 0, 62, 97, 2, T.c_white1); w.frame(-63, 59, 63, 98, 1, 3, T.c_brown1); lines(R, [('LEVERAGE AS A SERVICE', .20, 0xa03c14), ('4,000 pens. 0 sales. 1 dream.', .14, 0x3a1a10), ('Ask Val about nothing in particular', .13, 0x8a4a24)], p[0], 2.33, p[2] + .06, 0, 2.9, depth=.012, **k)
    r = np.random.default_rng(8); names = ('red', 'aqua', 'yellow', 'violet', 'rose', 'green', 'blue'); w.cells(-60, 55, 0, 60, 56, 12, T.c_brown1); w.cells(-60, 32, 0, 60, 33, 14, T.c_brown1)
    for i, u in enumerate(range(-52, 60, 15)): art(w, ('tee', 'mug', 'tote', 'cup', 'bear', 'mug', 'tote', 'tee')[i % 8], u, 33, 2, 6, tint(T, names[i % 7], names[(i + 3) % 7]))
    for i in range(4): a, b = x - 1.55 + (i % 2) * .5, z - .85 + (i // 2) * .4; L_ = T.c_yellow1, T.c_teal1, T.c_rose1, T.c_white1; H.box(a - .2, .05, b - .1, a + .2, .55, b + .1, L_[i]); H.box(a - .2, .30, b + .1, a + .2, .35, b + .125, T.c_brown1); [H.box(a + s - .0125, .55, b - .0125, a + s + .0125, .70, b + .0125, T.c_brown1) for s in (-.1, .1)]; H.box(a - .1125, .70, b - .0125, a + .1125, .725, b + .0125, T.c_brown1)
    for i, (a, b, y, s) in enumerate(((1.35, -.65, .05, .42), (1.30, -.65, .47, .34), (1.75, -.25, .05, .30))): H.box(x + a - s, y, z + b - s * .6, x + a + s * .9, y + (.42 if i < 2 else .36), z + b + s * .6, T.kraft1); H.box(x + a - s, y, z + b + s * .6, x + a + s * .9, y + .02, z + b + s * .6 + .01, T.kraft1); H.box(x + a - .05, y, z + b - s * .6, x + a + .05, y + (.425 if i < 2 else .375), z + b + s * .6 + .025, T.c_white1)
    for i in range(4):      # jars of pens
        a = c[0] - .6 + i * .36; b = c[1] - .02; turned(H, a, .95, b, [(0, .20, .10, (T.c_teal1, T.c_red1, T.gold1, T.c_navy1)[i], .07)]); [H.box(a + q[0], 1.0, b + q[1], a + q[0] + .025, 1.22 + r.random() * .1, b + q[1] + .025, G_(T, names[int(r.integers(7))])) for q in ((-.05, -.05), (0, -.0625), (.0375, 0), (-.0625, .0125), (0, .0375), (.05, .05))]


def finance_(R, H, T, x, z, w, n, k, G, c):
    p = (w.o + H.lo) * CELL
    for i in range(8): art(w, 'coin', -78 + i * 22, 14 + (i % 2) * 10, 0, 1, dict(a=T.gold1, b=T.c_brown1))
    w.cells(-64, 44, 0, 64, 96, 2, T.mahogany1); w.frame(-65, 43, 65, 97, 1, 3, T.gold1); lines(R, [('ACCRUAL WORLD TOUR', .24, 0xfff4d0), ('Is it fraud or is it Q4?', .17, 0xc8f0b8), ('CPE CREDITS WHILE YOU SLEEP', .15, 0xffd98a)], p[0], 2.24, p[2] + .06, 0, 2.9, depth=.012, **k)
    X, Z = s5(x - .75), s5(z - .2); turned(H, X, .05, Z, [(0, .15, .66, T.ebony1), (.15, .20, .62, T.gold1)]); y = .92; e = lambda A, B, C, a, b, d, u=0., v=0., q=0.: ((A - X - u) / a) ** 2 + ((B - y - v) / b) ** 2 + ((C - Z - q) / d) ** 2 < 1
    H.shape_(X - .9, .2, Z - .6, X + .95, 1.6, Z + .6, T.pig1, lambda A, B, C: e(A, B, C, .60, .46, .46) | e(A, B, C, .34, .32, .32, .42, .06) | (np.hypot(B - y - .02, C - Z) < .16) & (A > X) & (A < X + .80) | (np.hypot(np.abs(A - X) - .30, np.abs(C - Z) - .22) < .11) & (B < y) & (B > .25) | e(A, B, np.abs(C - Z) + Z, .10, .20, .08, .34, .42, .22))
    [H.box(X + .80, y - .03, Z + s - .02, X + .825, y + .06, Z + s + .025, T.c_rose1) for s in (-.07, .06)]; [ball(H, (X + .60, y + .20, Z + s * .235), (.035, .05, .03), T.c_black1) for s in (-1, 1)]; H.box(X - .15, y + .445, Z - .025, X + .15, y + .475, Z + .025, T.c_black1); dots(H, [(X - .60 - .10 * abs(math.sin(t)), y + .05 + t * .02, Z + .08 * math.cos(t * 2)) for t in np.linspace(0, 5, 40)], T.pig1, 2)
    r = np.random.default_rng(4)
    for i in range(9): a = x + 1.2 + (r.random() - .5) * .08; H.box(a - .26, .05 + i * .10, z - .70, a + .26, .15 + i * .10, z - .30, (T.c_red1, T.c_navy1, T.c_tan1)[i % 3]); H.box(a - .24, .075 + i * .10, z - .30, a + .28, .125 + i * .10, z - .275, T.c_white1)


STANDS_ = dict(trading=trading_, predictions=predictions_, dental=dental_, robotics=robotics_, swag=swag_, finance=finance_)


# ── small furniture of a fair ──
def rollup(R, H, T, x, z, title, line, c0, c1, r=0, seed=0):
    """a banner pulled out of its box: .9 wide, 2 m high, circles behind big letters"""
    name = f'rollup{x}{z}'; a, b = H.look([c0], grain=1, rough=.7, vary=.03), H.look([c1], grain=1, rough=.7, vary=.03); hi = H.look([sum(int(((c0 >> s) & 255) * .74 + 66) << s for s in (16, 8, 0))], grain=1, rough=.7, vary=.03); w = H.wall(x, 0, z, r)
    with H.group(name, cut=1, gives=1):
        w.cells(-19, 0, -6, 19, 4, 6, T.steel1); w.cells(-18, 79, -2, 18, 81, 1, T.steel1); w.cells(-17, 4, -1, 17, 79, 0, a); U, V = np.meshgrid(np.arange(-17, 17) + .5, np.arange(4, 79) + .5, indexing='ij'); masked(w, V < 30 + 5 * np.sin(U * .18 + seed), -17, 4, -1, 0, b)
        for i, (u, v, q) in enumerate(((-9, 34, 13), (10, 26, 11), (0, 14, 9))): masked(w, np.abs(np.hypot(U - u, V - v) - q) < 1.2, -17, 4, -1, 0, hi)
        w.cells(-1, 4, -3, 1, 79, -2, T.steel1)
    A = math.radians(r); p = (x + .004 * math.sin(A), z + .004 * math.cos(A)); k = dict(gives=name, cut=0); y = lines(R, [(t, .185, 0xffffff) for t in title.split('|')], p[0], 1.87, p[1], r, .76, depth=.008, font='marc', gap=.30, **k); lines(R, [(t, .10, 0xffe8b0) for t in line.split('|')], p[0], .86, p[1], r, .74, depth=.008, gap=.35, **k)


def flag(R, H, T, x, z, y0, y1, w_, c0, c1, rows, name, up):
    """a long cloth hung from the ceiling, lettered to the south"""
    a, b = H.look([c0], grain=1, rough=.85, vary=.04), H.look([c1], grain=1, rough=.85, vary=.04); n = q_(w_ / 2); W = H.wall(x, 0, z, 0); v0, v1 = q_(y0), q_(y1); U, V = np.meshgrid(np.arange(-n, n) + .5, np.arange(v0, v1) + .5, indexing='ij'); f = (V - v0) / (v1 - v0)
    with H.group(name, cut=0, gives=1):
        masked(W, f >= 0, -n, v0, -1, 0, a); masked(W, f < .30 + .10 * np.sin(U / n * 2.4 + 1), -n, v0, -1, 0, b); [masked(W, np.abs(np.hypot(U, V - v0 - (v1 - v0) * .20) - q) < .8, -n, v0, -1, 0, T.c_yellow1) for q in (5, 9, 13)]; W.cells(-n - 1, v1, -2, n + 1, v1 + 2, 1, T.steel1); W.cells(-n - 1, v0 - 2, -2, n + 1, v0, 1, T.steel1); [W.cells(s, v1 + 2, -1, s + 1, q_(up), 0, T.steel1, 'empty') for s in (-n + 4, n - 5)]
    lines(R, rows, x, y1 - .14, z + .004, 0, w_ - .16, depth=.008, font='marc', gives=name, cut=0)


def seat(H, T, x, z, look):
    """a padded chair of the hall, its back to the south"""
    H.box(x - .25, .375, z - .25, x + .25, .45, z + .225, look); H.box(x - .25, .35, z - .25, x + .25, .375, z + .25, T.gold1); H.box(x - .225, .525, z + .20, x + .225, .975, z + .25, look); H.box(x - .25, .975, z + .20, x + .25, 1.0, z + .25, T.gold1)
    for s in (-1, 1): p, q = sorted((x + s * .25, x + s * .225)); H.box(p, 0, z + .225, q, 1.0, z + .25, T.gold1); H.box(p, 0, z - .25, q, .35, z - .225, T.gold1)


def wheelstand(H, T, x, z):
    """the frame of the prize wheel; the wheel is the game's"""
    with H.group('wheel', cut=0): block(H, T, (x - .65, z - .4, x + .65, z + .4), [(0, .05, 0, T.c_black1), (.05, .10, -.05, T.gold1), (.10, .15, -.1, T.c_plum1)]); [dots(H, [(x + s * (.42 - .30 * t), .15 + 1.25 * t, z - .15) for t in np.linspace(0, 1, 60)], T.gold1, 3) for s in (-1, 1)]; H.shape_(x - .95, .4, z - .1, x + .95, 2.3, z, T.gold1, lambda X, Y, Z: np.abs(np.hypot(X - x, Y - 1.32) - .82) < .035); [H.box(x + .82 * math.cos(a) - .025, 1.32 + .82 * math.sin(a) - .025, z, x + .82 * math.cos(a) + .025, 1.32 + .82 * math.sin(a) + .025, z + .05, T.bulb1) for a in np.arange(16) * math.pi / 8]; H.shape_(x - .1, 2.1, z + .05, x + .1, 2.35, z + .1, T.c_red1, lambda X, Y, Z: np.abs(X - x) < (Y - 2.08) * .4)


def cutout(R, H, T, x, z):
    """a founder without a face: rays behind a black turtleneck, a hole where the head goes at 1.36 m"""
    w = H.wall(x, 0, z, 0); U, V = np.meshgrid(np.arange(-38, 38) + .5, np.arange(0, 79) + .5, indexing='ij'); d = np.hypot(U, V - 54.4); an = np.degrees(np.arctan2(V - 54.4, U)); on = d > 10
    with H.group('cutout', cut=1, gives=1):
        for m, L_ in ((on, T.c_violet1), (on & (np.mod(an, 30) < 13), T.c_rose1), (on & (d < 14), T.c_yellow1), (on & (((np.abs(U) < 9 + (54 - V) * .9) & (V < 44) & (V > 32)) | (np.abs(U) < 17) & (V <= 36) & (V > 10) | (np.abs(U) < 7) & (V < 50) & (V >= 40)), T.c_black1), (on & (np.hypot((np.abs(U) - 19) / 4, (V - 26) / 14) < 1), T.c_black1), (on & (V < 12), T.c_yellow1)): masked(w, m, -38, 0, 0, 2, L_)
        masked(w, (d > 10) & (d < 11.5), -38, 0, 2, 3, T.gold1); [H.box(x + s * .7 - .025, 0, z - .35, x + s * .7 + .025, .05, z, T.walnut1) for s in (-1, 1)]; [H.box(x + s * .7 - .025, 0, z - .05, x + s * .7 + .025, 1.3, z, T.walnut1) for s in (-1, 1)]
    fit(R, 'BE THE VISIONARY', x, .15, z + .054, 0, .15, 1.75, depth=.01, c=0x2a1050, gives='cutout', cut=0); fit(R, 'DISRUPT', x, 1.83, z + .054, 0, .17, 1.4, depth=.01, c=0xffffff, gives='cutout', cut=0); fit(R, 'I HAVE NO FURTHER QUESTIONS', x, .62, z + .054, 0, .07, .72, depth=.008, c=0xffffff, gives='cutout', cut=0)


def badges(R, H, T, x, z):
    """forty lanyards in a heap round a sign, all for the same man"""
    tones = ('rose', 'aqua', 'yellow', 'violet', 'orange'); r = np.random.default_rng(6)
    with H.group('badges', cut=0):
        turned(H, x, 0, z, [(0, .05, .84, T.c_black1), (.05, .10, .80, T.g_cyan1), (.10, .125, .78, T.night1)])
        for i in range(46): a = i * 2.4; q = math.sqrt(i / 46) * .66; y = .125 + (1 - q / .72) * .38; X, Z = x + math.cos(a) * q, z + math.sin(a) * q; L_ = G_(T, tones[i % 5]); H.shape_(X - .2, .125, Z - .2, X + .2, y + .06, Z + .2, L_, lambda A, B, C: np.abs(np.hypot(A - X, (C - Z) * 1.5) - .13) < .02); H.box(X - .05, .125, Z + .08, X + .05, y + .04, Z + .16, T.c_white1); H.box(X - .05, y + .015, Z + .08, X + .05, y + .04, Z + .16, G_(T, tones[(i + 2) % 5]))
        H.box(x - .025, .1, z - .125, x + .025, 1.15, z - .075, T.steel1); H.box(x - .475, 1.15, z - .125, x + .475, 1.65, z - .05, T.c_red1); w = H.wall(x, 1.15, z - .05, 0); w.cells(-17, 3, 0, 17, 13, 2, T.c_white1)
    fit(R, 'HELLO MY NAME IS', x, 1.56, z - .046, 0, .085, .82, depth=.008, c=0xffffff, cut=0); fit(R, 'STEVE', x, 1.35, z + .004, 0, .19, .78, depth=.01, c=0x1a1a24, cut=0)


def coffee(R, H, T, x, z, title='SERIES B(REW)'):
    """a cart with an awning, an espresso machine of brass, cups and buns"""
    with H.group('coffee', cut=1, gives=1):
        H.box(x - 1.0, .20, z - .4, x + 1.0, .90, z + .4, T.c_teal1); H.box(x - 1.05, .90, z - .475, x + 1.05, .95, z + .475, T.walnut1); f = H.wall(x, 0, z + .4, 0); f.frame(-36, 10, 36, 34, 1, 1, T.gold1)
        for s in (-1, 1): W = H.wall(x + s * .68, .24, z + .425, 0); U, V = np.meshgrid(np.arange(-10, 10) + .5, np.arange(-10, 10) + .5, indexing='ij'); d = np.hypot(U, V); masked(W, (np.abs(d - 8.6) < 1.1) | (d < 2) | (d < 8) & (np.minimum(np.abs(U), np.minimum(np.abs(V), np.minimum(np.abs(U + V), np.abs(U - V)) * .7)) < .55), -10, -10, 0, 2, T.gold1); [H.box(x + s * .95 - .025, .95, z + q - .025, x + s * .95 + .025, 2.20, z + q + .025, T.gold1) for q in (-.4, .4)]
        for i in range(44):      # the awning, in stripes, falls to the south
            a = x - 1.1 + i * .05; L_ = T.c_white1 if (i // 4) % 2 else T.c_teal1; H.shape_(a, 1.95, z - .55, a + .05, 2.55, z + .70, L_, lambda X, Y, Z: (np.abs(Y - 2.47 + (Z - z + .5) * .22) < .026) | (Z > z + .65) & (Y < 2.23) & (Y > 2.09 - .03 * math.cos((i % 4 - 1.5) * .9)))
        H.box(x - .85, .95, z - .25, x - .15, 1.35, z + .2, T.gold1); H.box(x - .80, 1.35, z - .2, x - .20, 1.375, z + .15, T.steel1); ball(H, (x - .5, 1.36, z - .02), (.17, .20, .17), T.gold1); W = H.wall(x - .5, .95, z + .2, 0); W.cells(-12, 3, 0, 12, 12, 1, T.c_black1); [W.cells(s, 9, 0, s + 3, 13, 5, T.steel1) for s in (-8, 5)]; [W.cells(s, 3, 1, s + 3, 6, 4, T.c_white1) for s in (-8, 5)]; W.cells(-2, 13, 0, 2, 15, 1, T.g_red1)
        for i in range(12): a, b = x + .15 + (i % 4) * .13, z - .25 + (i // 4) * .15; turned(H, a, .95, b, [(0, .125, (.04, .055), T.c_white1 if i % 3 else T.c_orange1)])
        for i in range(6): ball(H, (x + .75 + (i % 2) * .13, .99 + (i == 5) * .06, z - .2 + (i // 2) * .15), (.07, .05, .07), T.bread1)
    fit(R, title, x, .66, z + .40 + .03, 0, .17, 1.1, depth=.012, font='marc', c=0xffe0a0, gives='coffee', cut=0); fit(R, '$14 POUR-OVER · PRE-REVENUE', x, .42, z + .43, 0, .075, 1.0, depth=.008, c=0xfff6e0, gives='coffee', cut=0); R.lamp('area', at=(x, 2.15, z - .05), to=(0, -1, 0), power=9, size=(1.6, .5), color=WARM)


def pedestal(H, T, x, z, r=.45, glow='g_yellow1', name='plinths'):
    with H.group(name, cut=0): turned(H, x, 0, z, [(0, .05, r + .04, T.c_black1), (.05, .125, r, T.night1), (.10, .125, r + .02, getattr(T, glow, T.g_sun1)), (.125, .15, r - .03, T.night1)])
