"""Quiet rooms in cubes: riven stone in thin courses, slats and lattices of teak, ceilings of paper, raked sand, moon gates; and white halls with drapes, leaf gold and black marble.
Metres unless it says cells; the looks of cubes_street and those of calm(H)."""
import math
import numpy as np
from masonry import CELL, noise, dice, speck, veins
from cubes_street import *
from cubes_shore import soft


def calm(H):
    T = looks(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    grain_ = lambda s, ax: (lambda i, j, k: np.clip(1.6 + 1.3 * noise((i + k) * (.9 if ax == 'y' else .06), j * (.05 if ax == 'y' else .9), k * .1, s) + .5 * noise((i + k) * 1.9, j * 1.1, k * .2, s + 1), 0, 3.99) // 1)
    one('teak', [0x8a5832, 0x9a653b, 0xa97346, 0xb98352], grain_(401, 'y'), rough=.42, vary=.05, coat=.35); one('teakdark', [0x4a2f1e, 0x553724, 0x60402b], speck([2, 2, 1], 403, 4), rough=.6, vary=.06)
    def boards(i, j, k): c = k // 4; u = i + (c * 37) % 60; return np.where(np.mod(u, 60) == 0, 4, np.clip(1.6 + 1.4 * noise(u * .07, c * 7.3, 0 * i, 405) + .5 * (dice(u // 60, c, 0 * i, 406) - .5) * 3, 0, 3.99) // 1).astype(int)
    one('deck', [0x8f5e38, 0x9d6a41, 0xab774b, 0xb98657, 0x3a2619], boards, rough=.34, vary=.05, coat=.3)
    one('riven', [0x8b9087, 0x7c827a, 0x989c91, 0x6d756f], lambda i, j, k: np.clip(1.5 + 1.5 * noise((i + k) * .10, j * .5, k * .02, 410) + .5 * noise(i * .5, j * 1.3, k * .5, 411), 0, 3.99) // 1, rough=.62, vary=.07); one('slate', [0x3f4947, 0x47524f, 0x38413f], speck([3, 2, 2], 413, 5), rough=.34, vary=.06, tilt=.08); one('wetslate', [0x2c3638, 0x344043, 0x252d30], speck([3, 2, 2], 414, 4), rough=.12, vary=.07, tilt=.2, coat=.8)
    one('honed', [0x99a096, 0x929a90, 0xa2a99e, 0x868e85], veins(44, .03, 415), rough=.20, vary=.04, tilt=.06); one('honed2', [0x7f8a83, 0x77827b], veins(44, .03, 417), rough=.18, vary=.04, tilt=.06); one('pebble', [0xb9b6a8, 0x8d8f87, 0xd3cfc0, 0x6b6e69], speck([2, 2, 1, 1], 418), rough=.6, vary=.10)
    one('raked', [0xe6dcc6, 0xdcd1b9], speck([3, 1], 420), rough=.95, vary=.04); one('raked2', [0xc6baa0], rough=.95, vary=.04); one('paper', [0xfff0d8, 0xffecce], speck([3, 1], 422, 6), rough=.8, glow=1.15, vary=.02); one('paper_dim', [0xffe2b8], rough=.8, glow=.7, vary=.02); one('lime', [0xe9e2d3, 0xe2dac9], speck([3, 1], 423, 7), rough=.85, vary=.03)
    one('pooltile', [0x2f9d98, 0x3fb0a8, 0x268a88, 0x58c0b6], speck([3, 3, 2, 1], 425), rough=.22, vary=.06); one('cooltile', [0x2f7f9f, 0x3f93b2, 0x276f8e, 0x5fa9c4], speck([3, 3, 2, 1], 426), rough=.22, vary=.06); one('mossy', [0x5d7f3a, 0x6d9146, 0x4f6e32], speck([2, 2, 1], 428), rough=.95, vary=.14); one('boulder', [0x6a6f69, 0x7a7f77, 0x5b605b], lambda i, j, k: np.clip(1.3 + 1.6 * noise(i * .15, j * .15, k * .15, 429), 0, 2.99) // 1, rough=.8, vary=.07)
    # the white house
    one('chalk', [0xe9e5dd], rough=.55, vary=.03); one('snow', [0xefece5, 0xe6e2d9], speck([5, 1], 431, 6), rough=.12, vary=.03, tilt=.04); one('milkstone', [0xe6e2da, 0xdfdad0, 0xd6d0c4, 0xb9af9c], veins(40, .035, 432, 2), rough=.08, vary=.03, tilt=.05); one('noir', [0x0e0e10, 0x121214, 0x17171a, 0x8f8474], veins(36, .016, 434, 1), rough=.05, vary=.03, tilt=.05)
    one('leaf_gold', [0xe8b95e, 0xdcaa4c, 0xf2ca78, 0xcf9a3e], lambda i, j, k: np.searchsorted([.4, .72, .93], dice((i + k) // 3, j // 3, k // 3, 436)), rough=.30, metal=1, vary=.06, tilt=.4); one('pearl', [0xb9bdc4, 0xc2c6cc], speck([3, 1], 440, 5), rough=.6, vary=.04); one('voile', [0xf5f2ea], rough=.9, vary=.02); one('voile2', [0xe6e1d5], rough=.9, vary=.02); one('silk', [0xe9e4d8, 0xe3ddcf], speck([3, 1], 438, 6), rough=.45, vary=.03)
    return T


def riven(w, T, u0, u1, v0, v1, seed=1, look=None, d=1, deep=4):
    """stones of a hand's height, laid dry, some farther out than others"""
    g = np.random.default_rng(seed); look = look or T.riven1; v = v0
    while v < v1:
        h = min(int(g.integers(3, 6)), v1 - v); h = v1 - v if v1 - v - h < 3 else h; u = u0
        while u < u1: n = min(int(g.integers(9, 34)), u1 - u); n = u1 - u if u1 - u - n < 6 else n; w.cells(u, v, 0, u + n, v + h, d + int(g.integers(0, deep)), look); u += n
        v += h


def slats(w, T, u0, u1, v0, v1, wide=3, gap=2, d=0, deep=2, rails=()):
    """upright slats of teak before a dark ground, thin rails of brass across them"""
    w.cells(u0, v0, d, u1, v1, d + 1, T.teakdark1); [w.cells(u, v0, d + 1, min(u + wide, u1), v1, d + 1 + deep, T.teak1) for u in range(u0, u1, wide + gap)]; [w.cells(u0, v, d + 1, u1, v + 1, d + 2 + deep, T.brass1) for v in rails]


def lattice(H, T, x0, x1, z0, z1, y0, y1, bay=1.5):
    """a screen of teak between two rooms: posts, rails, thin upright bars one hand apart"""
    along = 0 if x1 - x0 > z1 - z0 else 2; L = (x1 - x0) if along == 0 else (z1 - z0); a0 = x0 if along == 0 else z0; bx = lambda p, q, e, v0, v1, look: H.box(p, v0, z0 - max(e, .0125), q, v1, z1 + max(e, .0125), look) if along == 0 else H.box(x0 - max(e, .0125), v0, p, x1 + max(e, .0125), v1, q, look); n = max(1, round(L / bay))
    for k in range(n + 1): p = a0 + L * k / n; bx(max(a0, p - .05), min(a0 + L, p + .05), .025, y0, y1, T.teak1)
    for v in (y0, y0 + .9, y1 - .75, y1 - .1): bx(a0, a0 + L, .0, v, v + .075, T.teak1)
    for p in np.arange(a0 + .10, a0 + L, .10): bx(p, p + .025, -.0, y0, y1, T.teak1)
    for v in np.arange(y1 - .60, y1 - .12, .15): bx(a0, a0 + L, 0, v, v + .025, T.teak1)


def paperceiling(H, T, q, y, bay=(1.62, 1.625), wide=.14, deep=.16):
    """beams of teak both ways, between them sheets of paper with light behind"""
    x0, z0, x1, z1 = q; nx, nz = round((x1 - x0) / bay[0]), round((z1 - z0) / bay[1]); H.box(x0, y, z0, x1, y + .05, z1, T.paper1)
    for k in range(nx + 1): p = x0 + (x1 - x0) * k / nx; H.box(max(x0, p - wide / 2), y - deep * (.7 if k % 3 else 1.3), z0, min(x1, p + wide / 2), y, z1, T.teak1)
    for k in range(nz + 1): p = z0 + (z1 - z0) * k / nz; H.box(x0, y - deep, max(z0, p - wide / 2), x1, y, min(z1, p + wide / 2), T.teak1)


def moongate(H, T, x, z, y, r, wide=.34, deep=.50, look=None, group='moon'):
    """a ring of stone blocks to walk through; it gives way as a whole"""
    look = look or T.riven1; n = 30
    with H.group(group, gives=1, cut=1):
        an = lambda X, Y: (np.arctan2(X - x, Y - y) / (2 * math.pi) * n) % n; e = lambda k: .030 * (dice(k.astype(int), 0 * k.astype(int), 0 * k.astype(int), 91) - .5)
        def f(X, Y, Z): a = an(X, Y); d = np.hypot(X - x, Y - y); return (d > r + e(a)) & (d < r + wide + 2 * e(a)) & (np.abs(Z - z) < deep / 2 + e(a)) & (np.abs(np.mod(a, 1) - .5) < .47)
        H.shape_(x - r - .5, 0, z - deep, x + r + .5, y + r + .5, z + deep, look, f); H.shape_(x - r - .5, 0, z - deep, x + r + .5, y + r + .5, z + deep, T.slate1, lambda X, Y, Z: (np.abs(np.hypot(X - x, Y - y) - r - wide / 2) < wide / 2 - .03) & (np.abs(Z - z) < deep / 2 - .04))


def hanging(w, T, u0, u1, v, seed=1, long=60, d=2, step=5):
    """greenery that falls over a ledge"""
    g = np.random.default_rng(seed); G = (T.mossy1, T.lawn21, T.lawn31)
    for u in range(u0, u1, step):
        n = int(long * g.uniform(.25, 1)); s = int(g.integers(0, 6)); x = u + int(g.integers(0, 3))
        for k in range(0, n, 3): q = int(round(1.4 * math.sin((k + s * 5) * .13))); w.cells(x + q, v - k - 3, d, x + q + 2 + (k % 2), v - k, d + 2 + int(g.integers(0, 2)), G[int(g.integers(3))])


def raking(H, T, q, stones, y=.10):
    """a garden of raked gravel in a frame: lines that run round the boulders like water"""
    x0, z0, x1, z1 = q; H.ring(q, 0, y + .10, .12, T.teak1); H.box(x0 + .12, 0, z0 + .12, x1 - .12, y - .025, z1 - .12, T.raked21); a, b = np.arange(x0 + .12, x1 - .12, CELL) + CELL / 2, np.arange(z0 + .12, z1 - .12, CELL) + CELL / 2; X, Z = np.meshgrid(a, b, indexing='ij'); f = np.mod(Z / .10 + .25 * np.sin(X * 1.3), 1)
    for x, z, r, *_ in stones: d = np.hypot(X - x, Z - z); f = np.where(d < r + .55, np.mod((d - r) / .10, 1), f)
    m = np.zeros((*f.shape, 1), bool); m[..., 0] = f < .56; i, j, k = H.c(x0 + .12, 0), H.c(y - .025, 1), H.c(z0 + .12, 2); H.cells(i, j, k, i + f.shape[0], j + 1, k + f.shape[1], T.raked1, np.transpose(m, (0, 2, 1)))
    for x, z, r, h, s in stones: e = lambda X, Y, Z: ((X - x) / r) ** 2 + ((Z - z) / (r * s)) ** 2 + ((Y - y) / h) ** 2 + .22 * noise(X * 3, Y * 3, Z * 3, int(x * 10)); H.shape_(x - r, 0, z - r, x + r, y + h, z + r, T.boulder1, lambda X, Y, Z: e(X, Y, Z) < .95); H.shape_(x - r - .1, y - .03, z - r - .1, x + r + .1, y + .05, z + r + .1, T.mossy1, lambda X, Y, Z: (((X - x) / (r + .06)) ** 2 + ((Z - z) / (r * s + .06)) ** 2 < 1) & (e(X, Y, Z) >= .95))


def drape(H, look, x, y0, y1, z, wide, along='x', pleat=.16, deep=.085, dark=None, tie=None, flare=None):
    """a pale curtain that hangs free, folds both ways; tie: gathered at that height"""
    n = q_(wide); m = q_(y1 - y0); D = q_(deep * 2 + .05); u, v, e = np.meshgrid((np.arange(n) + .5) * CELL - wide / 2, y0 + (np.arange(m) + .5) * CELL, (np.arange(D) + .5) * CELL - D * CELL / 2, indexing='ij'); k = 1.0
    if tie: t = np.clip(np.abs(v - tie) / np.where(v > tie, y1 - tie, tie - y0 + .4), 0, 1); k = .30 + .70 * t ** .7
    if flare: k = .17 + .83 * np.clip((v - flare) / (y1 - flare), 0, 1) ** 1.5      # a slender column of cloth that opens like a palm under the ceiling
    p = u / k; mid = deep * np.cos(2 * math.pi * p / pleat + 1.2 * np.sin(v * .9)) * (.75 + .25 * np.sin(p * 5)); on = (np.abs(p) < wide / 2) & (np.abs(e - mid) < .030); i, j, l = (H.c(x - wide / 2, 0), H.c(y0, 1), H.c(z, 2) - D // 2) if along == 'x' else (H.c(x, 0) - D // 2, H.c(y0, 1), H.c(z - wide / 2, 2)); tr = (lambda a: a) if along == 'x' else (lambda a: a.transpose(2, 1, 0))
    s = tr(on).shape; H.cells(i, j, l, i + s[0], j + s[1], l + s[2], look, tr(on)); dark and H.cells(i, j, l, i + s[0], j + s[1], l + s[2], dark, tr(on & (mid < -.045) & (v < 1e9)))


def sprung(w, T, u0, u1, v0, v1, d=0, look=None, bay=52):
    """white panelling: tall fields in thin mouldings, a line of leaf gold in each"""
    W = look or T.chalk1; n = max(1, round((u1 - u0) / bay)); w.cells(u0, v0, d, u1, v0 + 8, d + 3, T.milkstone1); w.cells(u0, v0 + 8, d, u1, v0 + 9, d + 2, T.gold1)
    for k in range(n):
        a, b = u0 + round((u1 - u0) * k / n) + 4, u0 + round((u1 - u0) * (k + 1) / n) - 4
        if b - a > 14: w.panel(a, v0 + 15, b, v1 - 6, [(1, 2, W), (1, 1, W), (2, 0, None), (1, 1, T.gold1), (None, 0, None)], d)
