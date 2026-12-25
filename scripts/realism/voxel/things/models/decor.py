"""Curtains and banners: cloth in even folds, two cubes thick, so that no light comes through"""
from vkit import *
import vox_lobby as lobby
GOLD = 'gold #dfc28c'; DEEP = 'gold #ae8d5a'


def folds(v, y0, y1, edge, n, amp, tones, dark=None, t=None):
    """cloth between edge(y) -> (left, right) in n folds; the valleys darker"""
    h = v.h; t = t or h * .6; ys = np.array([y0, y1]); xs = [e for y in np.linspace(y0, y1, 40) for e in edge(np.array([y]))]; a, b = float(np.min(xs)), float(np.max(xs))
    def w(x, y): l, r = edge(y); u = (x - l) / (r - l); return np.where((u >= -.001) & (u <= 1.001), amp * np.cos(tau * n * u) * (.8 + .2 * np.cos(u * 17)), np.nan)
    def f(x, y, z): p, q = w(x - h / 2, y), w(x + h / 2, y); m = w(x, y); p = np.where(np.isnan(p), m, p); q = np.where(np.isnan(q), m, q); return (z >= np.minimum(p, q) - t) & (z <= np.maximum(p, q) + t)
    v.sdf(f, (a - h, y0, -amp - 2 * h), (b + h, y1, amp + 2 * h), bands(lambda x, y, z: np.where(z < -amp * .25, 1, 0), *tones))


@thing('drape_velvet', seed=2, far='half')
def drape(v):
    folds(v, .05, 3.15, lambda y: (y * 0 - 1.0, y * 0 + 1.0), 9, .06, ('velvet #8c1a2c dye', 'velvet #64101f dye')); folds(v, 0, .05, lambda y: (y * 0 - 1.0, y * 0 + 1.0), 9, .06, (GOLD, DEEP)); v.cyl(0, 3.1625, -1.0, 1.0, .026, c=GOLD, ax='x')


@thing('drape_tied', seed=3, far='half')
def tied(v):
    T = 1.10; wide = lambda y: np.where(y > T, .22 + (.92 - .22) * np.clip((y - T) / 1.75, 0, 1) ** 1.7, .22 + .22 * np.clip((T - y) / T, 0, 1) ** .7)
    for s in (-1, 1):
        folds(v, 0, 2.95, (lambda y: (y * 0 - 1.2, -1.2 + wide(y))) if s < 0 else (lambda y: (1.2 - wide(y), y * 0 + 1.2)), 6, .05, ('velvet #9a8252 dye', 'velvet #75613a dye')); v.box(min(s * 1.2, s * .95), max(s * 1.2, s * .95), T - .025, T + .05, -.09, .09, GOLD); v.tube([(s * 1.0, T, .09), (s * .99, T - .16, .10)], .02, DEEP); v.lathe([(.035, T - .30), (.028, T - .16)], s * .99, .10, GOLD); v.ball(s * 1.30, 2.975, 0, .05, c=GOLD)
    v.cyl(0, 2.975, -1.275, 1.275, .026, c=GOLD, ax='x')


@thing('sheer', seed=5, far='half')
def sheer(v): folds(v, 0, 2.75, lambda y: (y * 0 - .75, y * 0 + .75), 11, .035, ('cloth #f6f4ee dye', 'cloth #e6e3da dye')); v.cyl(0, 2.7625, -.75, .75, .0126, c='steel #d5d7da', ax='x')


@thing('banner_herald', cell=.0125, seed=6, hang=True, far='half')
def banner(v):
    R = 'velvet #7c1730 dye'; v.poly([(-.40, -.03), (.40, -.03), (.40, -2.15), (0, -1.90), (-.40, -2.15)], -.0125, .0125, R)
    for s in (-1, 1): v.box(s * .3625, s * .3375, -2.1, -.03, .0, .0125, GOLD, mode='paint'); v.box(s * .3625, s * .3375, -2.1, -.03, .0125, .02, GOLD)
    for i in range(33): x = -.40 + i * .025; y = -2.15 + .25 * (1 - abs(x) / .40); v.box(x, x + .0125, y - .05, y + .0125, -.0125, .0125, GOLD)
    v.lathe([(.17, .0125), (.17, .025)], 0, -.75, GOLD, 'z'); v.lathe([(.1375, .0125), (.1375, .025)], 0, -.75, R, 'z')      # a crown in a ring
    v.poly([(-.095, -.80), (.095, -.80), (.115, -.665), (.055, -.72), (0, -.645), (-.055, -.72), (-.115, -.665)], .0126, .0375, GOLD); [v.ball(x, y, .03, .016, c=GOLD) for x, y in ((-.115, -.655), (0, -.635), (.115, -.655))]; v.box(-.095, .095, -.825, -.8125, .0126, .0375, DEEP)
    v.cyl(0, 0, -.46, .46, .019, c='wood #4e2f1c', ax='x'); [v.ball(s * .475, 0, 0, .032, c=GOLD) for s in (-1, 1)]
