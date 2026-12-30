"""Drawings of the high limit salon as numbers of tones on a grid: silk with blossoming branches and cranes, a carpet of clouds and peonies, two paintings, inlays. No Blender, no room: python drawings_salon.py OUT.png shows them all."""
import math
import numpy as np
import ornament as orn
from carpets import dot, edge, flower

TAU = 2 * math.pi


def disc(out, x, y, rx, ry, c, turn=0.):
    i, j = np.meshgrid(np.arange(out.shape[0]) + .5 - x, np.arange(out.shape[1]) + .5 - y, indexing='ij'); a, b = i * math.cos(turn) + j * math.sin(turn), -i * math.sin(turn) + j * math.cos(turn); out[(a / rx) ** 2 + (b / ry) ** 2 <= 1] = c


def bloom_(out, x, y, r, turn=0., bud=False):
    """a blossom of five petals: 3 rose, 4 ivory, 5 its heart of gold"""
    if bud: disc(out, x, y, r * .5, r * .6, 3); return
    for k in range(5): a = turn + k * TAU / 5; disc(out, x + math.sin(a) * r * .58, y + math.cos(a) * r * .58, r * .47, r * .47, 4 if (k + int(turn * 7)) % 5 else 3)
    disc(out, x, y, max(.8, r * .22), max(.8, r * .22), 5)


def silk(w, h, seed=1, crane=False, flip=False, moon=False):
    """a length of painted silk [w][h], h upwards: a tree in blossom grows through it, leaves, now and then a crane or a moon
    -> 0 ground 1 bark 2 light of the bark 3 rose 4 ivory 5 gold 6 leaf 7 light leaf 8 black 9 red 10 moon"""
    g = np.random.default_rng(seed); out = np.zeros((w, h), int)
    if moon: disc(out, w * .66, h * .78, w * .21, w * .21, 10)
    n = 60; t = np.linspace(0, 1, n); s = g.uniform(.10, .18); x = w * (.18 + .46 * t ** 1.2) + w * s * np.sin(t * 7 + g.uniform(0, 1.2)); y = h * (-.02 + .92 * t); trunk = list(zip(x, y)); twigs = []
    for k in range(9):
        q = .16 + .80 * k / 8; m = int(q * (n - 1)); side = 1 if k % 2 == 0 else -1; L = w * g.uniform(.34, .56) * (1.05 - .35 * q); a = side * g.uniform(.75, 1.15); u = np.linspace(0, 1, 24); X = x[m] + np.sin(a) * L * u; Y = y[m] + np.cos(a) * L * u * .9 - .22 * L * np.sin(u * math.pi) * (.4 if k % 3 else -.5); twigs.append(list(zip(X, Y)))
    for p in twigs: out[orn.curve(p, w, h, 1.5, .9)] = 1
    d, at = orn.near(trunk, w, h); wide = np.interp(at, [0, .5, 1], [w * .055, w * .034, .8]); out[d <= wide] = 1; X, _ = orn.mids(w, h); out[(d <= wide * .45) & (np.mod(np.floor(at * 60), 5) < 3) & (wide > 1.4)] = 2
    for i, p in enumerate(twigs):
        for q in (.35, .6, .82, 1.0):      # leaves first, flowers over them
            a, b = p[int(q * 23)]; r = g.uniform(0, TAU)
            for e in (0, 1.7): disc(out, a + 2.4 * math.cos(r + e), b + 2.4 * math.sin(r + e), 2.9, 1.15, 6 + int(e > 0), r + e)
        for q in (.5, .78, 1.0): a, b = p[int(q * 23)]; bloom_(out, a + g.uniform(-1, 1), b + g.uniform(-1, 1), g.uniform(3.6, 5.2), g.uniform(0, 1.2), q == .78 and i % 3 == 0)
    a, b = trunk[-1]; bloom_(out, a, b, 4.8, .4)
    if crane: i, j = orn.mids(w, h); keep = d <= wide; out[(np.hypot((i - w * .68) / (w * .33), (j - h * .24) / (h * .21)) < 1) & ~keep] = 0; crane_(out, w * .66, h * .17, h * .20)
    return out[::-1] if flip else out


def crane_(out, x, y, s):
    """a standing crane, s cells to its back: ivory, black tail, red cap"""
    k = s / 20
    for dx in (-1.6, 1.4): out[orn.curve([(x + dx * k, y + 9 * k), (x + dx * k + .8 * k, y + 1 * k), (x + dx * k - .4 * k, y - 8 * k)], *out.shape, 1.0)] = 5
    disc(out, x, y + 12 * k, 8 * k, 4.6 * k, 4, .22); disc(out, x - 7.5 * k, y + 9.2 * k, 4.6 * k, 2.4 * k, 8, .5); out[orn.curve([(x + 6 * k, y + 14 * k), (x + 9.5 * k, y + 19 * k), (x + 7 * k, y + 24 * k), (x + 8.6 * k, y + 28 * k)], *out.shape, 2.4 * k, 1.6 * k)] = 4
    out[orn.curve([(x + 7.2 * k, y + 22 * k), (x + 7.6 * k, y + 26 * k)], *out.shape, 1.6 * k)] = 8; disc(out, x + 9 * k, y + 28.6 * k, 1.9 * k, 1.5 * k, 4); disc(out, x + 8.6 * k, y + 30.0 * k, 1.3 * k, .8 * k, 9); out[orn.curve([(x + 10.5 * k, y + 28.4 * k), (x + 15 * k, y + 27.4 * k)], *out.shape, 1.0)] = 5


def cloud(x, y, r):
    """an auspicious cloud: three curls on a tail -> 1 outline 2 inside, on places about its middle"""
    d = np.full(x.shape, 9e9)
    for cx, cy, q in ((-.62, .05, .46), (.0, .30, .60), (.64, .02, .48), (.05, -.18, .52)): d = np.minimum(d, np.hypot(x - cx * r, y - cy * r) - q * r)
    out = np.where(d < 0, 2, 0); out[(d < 0) & (d > -1.25)] = 1
    for cx, cy, q, s in ((-.62, .05, .46, 1), (.0, .30, .60, -1), (.64, .02, .48, 1)):
        a = np.arctan2(y - cy * r, (x - cx * r) * s); e = np.hypot(x - cx * r, y - cy * r) / (q * r); c = np.abs(np.mod(e * 1.55 - a / TAU + .15, 1) - .5); out[(e < .72) & (c < .5 / max(2.2, q * r * .32)) & (out > 0)] = 1
    return out


def clouds(w, d, u0=0, v0=0, P=80):
    """the salon's carpet: gold clouds and peonies adrift on plum -> 0 plum 1 its shade 2 gold 3 old gold 4 rose 5 pale rose 6 jade 7 ivory"""
    i, j = np.meshgrid(np.arange(w) + u0, np.arange(d) + v0, indexing='ij'); out = np.zeros((w, d), int); out[dot(i, j, 5)] = 1; wrap = lambda a, o, p: np.mod(a - o + p / 2, p) - p / 2 + .5
    for ou, ov, r, kind in ((0, 0, 15, 0), (P / 2, P / 2, 15, 0), (P / 2, 0, 12, 1), (0, P / 2, 12, 1)):
        x, y = wrap(i, ou, P), wrap(j, ov, P)
        if kind == 0: s = 1 if ou == 0 else -1; c = cloud(x * s, -y, r); out[c == 2] = 1; out[c == 1] = 2
        else:
            for a in range(6): q = a * TAU / 6 + .3; u, v = x * math.cos(q) + y * math.sin(q), -x * math.sin(q) + y * math.cos(q); m = (np.abs(v) < 2.6 * np.clip(1 - np.abs(u - r * 1.25) / (r * .55), 0, 1) ** .7); out[m] = 6; out[m & (np.abs(v) < .5)] = 3
            F = flower(x, y, r, 7, .2, 1.5, .7); 
            for k, c in ((1, 3), (2, 4), (3, 2), (4, 5), (5, 4), (6, 2)): out[F == k] = c
    return out


def plum(w, d):
    """an inlay for black stone: a net of thin gold with a blossom at every crossing -> 0 stone 1 gold 2 ivory 3 rose"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); s = 28; a, b = np.mod(i + j, s), np.mod(i - j, s); out = np.zeros((w, d), int); out[(np.minimum(a, s - a) < 1) | (np.minimum(b, s - b) < 1)] = 1
    for o in (0, s // 2):
        x, y = np.mod(i - o + s / 2, s) - s / 2, np.mod(j - o + s / 2, s) - s / 2; out[np.abs(x) + np.abs(y) < 5.5] = 0; r = np.hypot(x, y); an = np.arctan2(y, x); m = r < 3.0 + 1.3 * np.cos(an * 4); out[m] = 2; out[r < 1.2] = 1
    return out


def favourite(w=96, h=52):
    """a painting: a horse at full stretch before a stand and an evening sky -> colours [w][h][3]"""
    i, j = np.meshgrid(np.arange(w) + .5, np.arange(h) + .5, indexing='ij'); t = np.clip((j - 14) / (h - 14), 0, 1)[..., None]; C = np.array((236, 190, 128)) * (1 - t) + np.array((92, 116, 140)) * t; C = np.round(C / 10) * 10; g = np.random.default_rng(5)
    for x, y, r in ((18, 40, 9), (34, 43, 7), (70, 41, 10), (86, 38, 6)): C[((i - x) / (r * 1.6)) ** 2 + ((j - y) / (r * .4)) ** 2 < 1] = (244, 220, 184)
    for x in range(0, w, 7): r = g.uniform(5, 8); C[((i - x) / 6.) ** 2 + ((j - 15) / r) ** 2 < 1] = (52, 74, 56) if (x // 7) % 2 else (66, 88, 60)
    C[j < 15] = (92, 116, 62); C[(j < 15) & (np.mod(np.floor(j), 4) < 1)] = (78, 102, 54); C[j < 5] = (150, 112, 70); C[(np.abs(j - 17) < .7)] = (238, 230, 212); C[(np.mod(i, 12) < 1) & (j > 12) & (j < 18)] = (238, 230, 212)
    M = np.zeros((w, h), int); B, D, S = 1, 2, 3; ln = lambda p, a, b, c: M.__setitem__(orn.curve(p, w, h, a, b), c)
    ln([(33, 21), (24, 16), (13, 13)], 4.4, 1.8, D); ln([(35, 20), (28, 12), (18, 9)], 5.0, 1.8, B); ln([(60, 20), (71, 15), (82, 16)], 4.2, 1.8, D); ln([(58, 20), (68, 11), (79, 9)], 4.8, 1.8, B); disc(M, 47, 23, 17, 7.2, B, .05); disc(M, 35, 23.5, 7.5, 7, B); disc(M, 59, 24, 6.5, 6.8, B); ln([(60, 26), (70, 34), (75, 37)], 8.5, 5, B); ln([(73, 37), (84, 34)], 5.4, 3.2, B); ln([(74, 40), (75, 42)], 1.6, 1.2, B); ln([(60, 31), (66, 36), (72, 41)], 2.6, 1.8, S); ln([(29, 25), (19, 28), (9, 26)], 3.4, 1.6, S); ln([(82, 34), (74, 36)], .9, .9, S)
    for x, y in ((12, 13), (17, 9), (82, 16), (79, 9)): disc(M, x, y, 1.6, 1.3, S)
    C[M == B] = (112, 58, 34); C[M == D] = (74, 38, 26); C[M == S] = (30, 20, 20); lit = (M == B) & (j > 27); C[lit] = (150, 86, 50); C[(M == B) & (j < 19) & (i > 36) & (i < 58)] = (88, 44, 28)
    J = np.zeros((w, h), int); J[orn.curve([(47, 30), (53, 38)], w, h, 7, 6.5)] = 1; J[orn.curve([(48, 30), (54, 27), (50, 21)], w, h, 4, 2.6)] = 2; J[orn.curve([(53, 37), (62, 33)], w, h, 2.8, 2.2)] = 1; disc(J, 56.5, 42.5, 3.6, 3.4, 3); C[J == 1] = (178, 34, 44); C[J == 2] = (240, 232, 214); C[J == 3] = (226, 178, 70); C[(J == 1) & (np.mod(np.floor(i - j), 7) < 2)] = (240, 232, 214)
    return C.clip(0, 255).astype(np.uint8)


def lilies(w=96, h=52):
    """a painting: water lilies in the light of evening -> colours [w][h][3]"""
    i, j = np.meshgrid(np.arange(w) + .5, np.arange(h) + .5, indexing='ij'); g = np.random.default_rng(11); f = np.sin(i * .11 + 1.2 * np.sin(j * .3)) + np.sin(j * .55 + i * .05); C = np.zeros((w, h, 3)); C[:] = (44, 84, 104); C[f > .5] = (64, 112, 122); C[f > 1.2] = (120, 134, 168); C[f < -.7] = (34, 62, 92); C[f > 1.6] = (206, 156, 150)
    for x, y, r in ((14, 12, 9), (30, 22, 8), (50, 10, 11), (70, 20, 9), (84, 10, 9), (22, 36, 6), (58, 34, 7), (82, 34, 6), (42, 40, 5)):
        d = ((i - x) / r) ** 2 + ((j - y) / (r * .42)) ** 2; C[d < 1] = (60, 118, 74); C[(d < .72) & (j > y - r * .05)] = (104, 156, 88); C[(d < 1) & (np.abs(i - x - (j - y) * 1.4) < .8) & (j < y)] = (38, 74, 84)
    for x, y, r in ((17, 15, 5.2), (52, 14, 6.4), (72, 23, 5), (31, 25, 4), (59, 37, 3.6), (86, 13, 4.4)):
        for a in np.linspace(-1.25, 1.25, 7): p = np.zeros((w, h), int); disc(p, x + math.sin(a) * r * .6, y + math.cos(a) * r * .42, r * .20, r * .52, 1, -a); C[p > 0] = (250, 222, 226) if abs(a) < .9 else (232, 152, 170)
        C[np.hypot(i - x, j - y) < r * .20] = (246, 200, 90)
    return C.clip(0, 255).astype(np.uint8)


SHOW = dict(silk=((0x1c4f50, 0x6a4a2c, 0xb48a4c, 0xe08a94, 0xf4e8d4, 0xe6b456, 0x3f8a62, 0x7fb878, 0x18181a, 0xc8303a, 0xe8c878), lambda: np.concatenate([silk(56, 104, 3, crane=True)[:, ::-1], silk(56, 104, 4)[:, ::-1], silk(56, 104, 7, moon=True, flip=True)[:, ::-1], silk(40, 104, 9)[:, ::-1]])),
    clouds=((0x3a1230, 0x2c0c25, 0xd09a48, 0x8a6030, 0xb03a56, 0xe89aa2, 0x2f6a58, 0xf0dfc2), lambda: clouds(240, 160)), plum=((0x1c1b1d, 0xd6a850, 0xf0e6d2, 0xe08a94), lambda: plum(112, 84)))
if __name__ == '__main__':
    import sys
    from PIL import Image
    ims = []
    for tones, f in SHOW.values(): a = f(); c = np.array([[(t >> s) & 255 for s in (16, 8, 0)] for t in tones], np.uint8)[a]; ims.append(Image.fromarray(c.transpose(1, 0, 2)).resize((a.shape[0] * 4, a.shape[1] * 4), 0))
    for a in (favourite(), lilies()): ims.append(Image.fromarray(a.transpose(1, 0, 2)[::-1]).resize((a.shape[0] * 7, a.shape[1] * 7), 0))
    W = 1700; x = y = h = 0; O = Image.new('RGB', (W, 5600))
    for m in ims:
        if x + m.width > W: x = 0; y += h + 10; h = 0
        O.paste(m, (x, y)); x += m.width + 10; h = max(h, m.height)
    O.crop((0, 0, W, y + h)).save(sys.argv[1])
