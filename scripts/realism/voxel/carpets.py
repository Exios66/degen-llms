"""Carpets, rugs and inlays of the casino as numbers of tones on a grid (one number a cube). No Blender, no room: python carpets.py OUT.png shows them all."""
import math
import numpy as np
import ornament as orn

TAU = 2 * math.pi


def flower(x, y, r, n=8, turn=0., tip=1.6, fat=.62):
    """an open lotus seen from above, on places x, y about its middle -> 0 outside, 1 rim of the petals behind, 2 petals behind, 3 rim in front, 4 petals in front, 5 ring, 6 heart"""
    d = np.hypot(x, y) / r; out = np.zeros(d.shape, int); a0 = np.arctan2(x, -y) + turn
    for off, size, edge, fill in ((.5, 1.0, 1, 2), (0., .74, 3, 4)):
        a = np.abs(np.mod(a0 / TAU * n + off, 1) - .5) * 2; t = d / size      # 0 in the middle of a petal, 1 between two
        wide = np.clip(np.sin(np.pi * np.clip(t, 0, 1) ** tip), 0, 1) ** fat; m = (a < wide) & (t < 1); out[m] = edge; e = 1.15 / (r * size * TAU / n * np.maximum(t, .15)); out[m & (a < wide - e * 2) & (t < 1 - 1.3 / (r * size))] = fill
    out[d < .27] = 5; out[d < .19] = 6; return out


def frond(x, y, L, lean=.0, n=9, wide=.34):
    """a palm leaf that rises from the origin along +y -> 1 where a leaflet or its stem is, 2 on the stem"""
    t = y / L; c = lean * L * t * t; s = x - c; w = wide * L * np.clip(np.sin(np.pi * np.clip(t * .92 + .10, 0, 1)), 0, 1) ** .7; k = np.mod(t * n - np.abs(s) / L * n * .8, 1); return np.where((t > 0) & (t < 1), np.where(np.abs(s) < .55, 2, np.where((np.abs(s) < w) & (k < .56), 1, 0)), 0)


def seas(w, d, u0=0, v0=0, P=72):
    """the casino's carpet, wall to wall: ogees of burgundy and midnight between gold bands, in them red and teal lotus in gold rings with crossed palm leaves
    -> 0 burgundy 1 its shade 2 midnight 3 its shade 4 gold 5 red 6 coral 7 teal 8 sea green 9 ivory 10 old gold"""
    i, j = np.meshgrid(np.arange(w) + u0, np.arange(d) + v0, indexing='ij'); out = np.zeros((w, d), int); Q = P * 4 // 3; half = Q // 2
    for ou, ov, kind in ((0, 0, 0), (P // 2, half, 1)):
        x = np.mod(i + P // 2 - ou, P) - P // 2 + .5; y = np.mod(j + half - ov, Q) - half + .5; f = P / 4 * (1 + np.cos(TAU * y / Q)) * .5 + P / 4 * np.clip(1 - np.abs(y) / half, 0, 1); mine = (np.abs(x) < f + 1e-6) & (np.abs(y) < half); g = f - np.abs(x)
        slope = 1. / np.sqrt(1 + (P / 4 * (np.pi / Q) * np.abs(np.sin(TAU * y / Q)) + P / 4 / half) ** 2); e = g * slope; c = np.full(i.shape, (0, 2)[kind]); c[dot(i, j, 6, kind) & (e > 5)] = (1, 3)[kind]
        for s in (-1, 1):      # palm leaves crossed over and under the flower
            for up in (-1, 1): q = frond(x * s * math.cos(.52) + (y * up + 0) * -math.sin(.52), x * s * math.sin(.52) + y * up * math.cos(.52), half * .74, .10, 8, .27); m = (q > 0) & (e > 3); c[m] = np.where(q == 2, 4, (10, 8)[kind])[m]
        r = np.hypot(x, y); F = flower(x, y, P * .185, 8, 0 if kind else TAU / 16); c[r < P * .235] = (1, 3)[kind]; c[np.abs(r - P * .225) < .6] = 4; t = [(0, 9, 5, 4, 6, 4, 9), (0, 9, 7, 4, 8, 4, 9)][kind]
        for k in range(1, 7): c[F == k] = t[k]
        for k in range(8): a = k * TAU / 8 + TAU / 16; c[np.hypot(x - P * .225 * math.sin(a), y - P * .225 * math.cos(a)) < 1.3] = 9
        c[e < 3.4] = (1, 3)[kind]; c[e < 1.35] = 4; c[(e > 2.4) & (e < 3.4) & (np.mod(j, 4) < 2)] = 10; c[(np.abs(y) > half - 5)] = 4; out[mine] = c[mine]
    return out


def dot(i, j, n, off=0): return (np.mod(i + j + off, n) == 0) & (np.mod(i - j + off, n) == 0)


def edge(mask):
    """how many cubes a place lies from the border of its piece of carpet, 0 at the border"""
    from scipy.ndimage import distance_transform_cdt
    return distance_transform_cdt(np.pad(mask, 1), 'chessboard')[1:-1, 1:-1] - 1


def bordered(out, e, along):
    """a border for a carpet of any outline: e as `edge` gives it, `along` a running number"""
    m = (e >= 0) & (e < 7); out[m] = 3; out[(e == 0) | (e == 6)] = 4; t = np.abs(np.mod(along, 10) - 4.5) + np.abs(e - 3); out[m & (t < 3)] = 10; out[m & (t < 1.6)] = 5; return out


def pond(w, d):
    """the great rug of the pit: a lily pond with a lotus as large as a table, waves, leaves in the corners, a border of shells between gold keys
    -> 0 deep teal 1 its shade 2 wave 3 gold 4 rose 5 pink 6 ivory 7 leaf 8 light leaf 9 red 10 black"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); x, y = i + .5 - w / 2, j + .5 - d / 2; b = np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j)); out = np.zeros((w, d), int)
    # water: scales of waves
    s = 22; row = j // (s // 2); u = np.mod(i + (row % 2) * s // 2, s) - s / 2 + .5; v = np.mod(j, s // 2) + .5; r = np.hypot(u, v - s // 2 - 1); out[(r > s * .43) & (r < s * .53)] = 1; out[(r > s * .24) & (r < s * .30)] = 1
    q = np.hypot(x / 1.38, y); R = d * .36; ring = np.abs(q - R * 1.06)
    # leaves of the pond under the flower
    for k in range(10):
        a = k * TAU / 10 + .31; cx, cy = R * 1.24 * 1.38 * math.cos(a), R * 1.14 * math.sin(a); rr = np.hypot(x - cx, y - cy); an = np.arctan2(y - cy, x - cx); pad = (rr < R * .235) & (np.abs(np.mod(an - a - math.pi + math.pi, TAU) - math.pi) > .24); out[pad] = 7; out[pad & (rr > R * .235 - 2)] = 8; out[pad & (np.abs(np.mod(an * 9 / TAU, 1) - .5) < .10) & (rr > R * .05)] = 8
    out[q < R * 1.04] = 1; out[(q < R * 1.06) & (q > R * 1.02)] = 3; out[(q < R * 1.0) & (q > R * .985)] = 3; F = flower(x / 1.38, y, R * .97, 12, 0, 1.5, .7); t = (0, 3, 9, 3, 4, 3, 6)
    for k in range(1, 7): out[F == k] = t[k]
    G = flower(x / 1.38, y, R * .56, 12, TAU / 24, 1.5, .7); t = (0, 3, 5, 3, 6, 3, 10)
    for k in range(1, 7): out[G == k] = t[k]
    # corners: fans of palm
    a, c = np.minimum(i, w - 1 - i) - 26, np.minimum(j, d - 1 - j) - 26; r = np.hypot(a, c); th = np.arctan2(c, a); fan = (a >= 0) & (c >= 0) & (r < d * .235); out[fan] = 1; ray = np.abs(np.mod(th / (math.pi / 2) * 9, 1) - .5); out[fan & (ray < .33) & (r < d * .235 * (1 - .14 * (ray * 2) ** 2) - 3)] = 7; out[fan & (ray < .07)] = 3; out[fan & (r > d * .235 - 2)] = 3; out[fan & (r < d * .06)] = 9; out[fan & (np.abs(r - d * .06) < 1.2)] = 3
    # border
    m = b < 26; out[m] = 10; run = np.where(np.minimum(i, w - 1 - i) < np.minimum(j, d - 1 - j), np.abs(y), np.abs(x)); K = orn.key(1); k = K[np.mod(run.astype(int), 8), np.clip(b - 2, 0, 6)] & (b >= 2) & (b < 9); out[k] = 3; out[(b == 0) | (b == 10) | (b == 24) | (b == 25)] = 3
    p = 26; u = np.mod(run + p / 2, p) - p / 2; v = b - 12; r = np.hypot(u, v + 1); th = np.arctan2(u, v + 2); sh = (r < 10.5) & (v >= 0) & (np.abs(u) < 10); out[m & sh] = 4; out[m & sh & (np.abs(np.mod(th * 3.2, 1) - .5) < .17)] = 6; out[m & sh & (r > 9)] = 3; g = np.abs(np.abs(u) - 13) + np.abs(b - 17.5); out[m & (g < 3.4) & (b > 11)] = 7; out[m & (g < 1.6) & (b > 11)] = 3; return out


def runner(w, d, per=52):
    """a long rug with a chain of lozenges, open leaves in them -> 0 field 1 dark 2 gold 3 ivory 4 second colour 5 light of the field"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); x, y = np.abs(i + .5 - w / 2), j + .5 - d / 2; b = np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j)); out = np.zeros((w, d), int); n = max(1, round(d / per)); p = d / n; v = np.abs(np.mod(y + (p / 2 if n % 2 else 0), p) - p / 2); L = x * per / w * 1.32 + v; out[dot(i, j, 8)] = 5
    for r, c in ((.47, 2), (.445, 1), (.36, 2), (.345, 4), (.17, 2), (.15, 3), (.08, 4), (.045, 2)): out[L < per * r] = c
    out[(np.abs(x * 1.3 - v) < 1.4) & (L < per * .345) & (L > per * .17)] = 3; g = x * 1.3 + np.abs(v - p / 2); 
    for r, c in ((7, 2), (5.6, 4), (2.6, 2)): out[(g < r)] = c
    for lo, hi, c in ((0, 1, 1), (1, 3, 2), (3, 8, 1), (8, 9, 2)): out[(b >= lo) & (b < hi)] = c
    run = np.where(np.minimum(i, w - 1 - i) < np.minimum(j, d - 1 - j), np.abs(y), x); out[(b >= 3) & (b < 8) & (np.abs(np.mod(run, 8) - 4) + np.abs(b - 5.5) < 2.4)] = 3; return out


def deco(w, d, s=28):
    """a rug of fans, row upon row -> tones as `runner`"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); x = i + .5 - w / 2; b = np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j)); out = np.zeros((w, d), int); h = s // 2
    for k in range(2):      # each fan covers the feet of the two behind it
        for n in range(-1, d // h + 3):
            if n % 2 != k: continue
            u = np.mod(x + (s / 2 if n % 2 else 0) + s / 2, s) - s / 2; v = n * h - j - .5; r = np.hypot(u, v); m = (r < s / 2) & (v >= -h) ; out = np.where(m & (v >= 0) & (v < h), fan_(r / (s / 2), np.arctan2(u, v)), out)
    for lo, hi, c in ((0, 1, 1), (1, 2, 2), (2, 7, 1), (7, 8, 2)): out[(b >= lo) & (b < hi)] = c
    run = np.where(np.minimum(i, w - 1 - i) < np.minimum(j, d - 1 - j), j, i); out[(b >= 3) & (b < 6) & (np.mod(run, 6) < 3)] = 4; return out


def shell(x, y, r, n=7):
    """a scallop, its hinge down (+y) -> 0 outside 1 rim 2 rib 3 between ribs 4 hinge"""
    yy = -(y - r * .55); a = np.arctan2(x, yy); d = np.hypot(x, yy); out = np.zeros(d.shape, int); R = r * 1.45 * (1 - .10 * (np.abs(a) / 1.1) ** 2 + .035 * np.abs(np.cos(a / 2.2 * n * math.pi / 1.0))); m = (np.abs(a) < 1.08) & (d < R); out[m] = 3; out[m & (np.abs(np.mod(a / 2.16 * n + .5, 1) - .5) > .30)] = 2; out[m & ((d > R - 1.3) | (np.abs(a) > 1.08 - 1.2 / np.maximum(d, 1)))] = 1; out[(np.abs(x) < r * .36) & (yy > -r * .10) & (yy < r * .20)] = 4; return out


def star5(x, y, r, turn=0., q=.46): a = np.abs(np.mod(np.arctan2(x, -y) + turn + TAU / 20, TAU / 5) - TAU / 10); return np.hypot(x, y) < r * q * math.sin(TAU / 10) / (np.sin(a) + q * np.sin(TAU / 10 - a))


def reef(w, d, u0=0, v0=0, P=84):
    """the carpet of the south floor: long waves of teal and midnight with crests of foam and gold, coral shells and gold stars riding on them
    -> 0 teal 1 its shade 2 midnight 3 its shade 4 gold 5 foam 6 coral 7 light coral 8 sea green 9 ivory"""
    i, j = np.meshgrid(np.arange(w) + u0, np.arange(d) + v0, indexing='ij'); x, y = i + .5, j + .5; Q = P // 2; f = 9 * np.sin(TAU * x / P) + 3 * np.sin(TAU * 2 * x / P + .6); s = y + f; k = np.floor(s / Q).astype(int); t = np.mod(s, Q); out = np.where(k % 2 == 0, 0, 2)
    for a, b, c in ((0, 1.3, 4), (1.3, 3, 9), (3, 4.4, 4), (7, 8.2, 8), (11, 12, 8)): out[(t >= a) & (t < b)] = c
    m = (t > Q - 9) & (np.mod(x * .5 + t * .5, 6) < 1.4); out[m] = np.where(k % 2 == 0, 1, 3)[m]; out[(t > 15) & (t < Q - 11) & dot(i, j, 7)] = np.where(k % 2 == 0, 1, 3)[(t > 15) & (t < Q - 11) & dot(i, j, 7)]
    for ou, ov, kind in ((P * .25, Q * .60, 0), (P * .75, Q * .60, 1), (P * .75, Q * 1.60, 0), (P * .25, Q * 1.60, 1)):
        cx = np.mod(x - ou + P / 2, P) - P / 2; off = 9 * math.sin(TAU * ou / P) + 3 * math.sin(TAU * 2 * ou / P + .6); cy = np.mod(y + off - ov - 0 + Q, 2 * Q) - Q
        if kind == 0:
            F = shell(cx, cy, 11.5); 
            for q, c in ((1, 4), (2, 6), (3, 7), (4, 9)): out[F == q] = c
        else: out[star5(cx, cy, 11.5, .2)] = 4; out[star5(cx, cy, 8.4, .2)] = 6; out[star5(cx, cy, 3.6, .2)] = 9
    return out


def whirl(w, d):
    """the rug under the great wheel: a sun of bent rays in the colours of the reef, shells round it, a border of waves
    -> 0 teal 1 midnight 2 gold 3 coral 4 foam 5 sea green 6 ivory 7 dark"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); x, y = i + .5 - w / 2, j + .5 - d / 2; b = np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j)); r = np.hypot(x / 1.34, y); R = d * .40; a = np.arctan2(y, x / 1.34); out = np.zeros((w, d), int); p = np.mod((a / TAU + .13 * r / R) * 24, 6); k = np.floor(p).astype(int); q = p - k; out = np.array((0, 3, 1, 5, 7, 6))[k]; e = np.minimum(q, 1 - q) * TAU * np.maximum(r, 1) / 24; out[e < .75] = 2; out[r < R * .30] = 7
    far = r > R; out[far] = 1; out[far & dot(i, j, 9)] = 0; out[np.abs(r - R) < 2.2] = 2; out[(r > R - 9) & (r < R - 2)] = 7; out[(r > R - 8) & (r < R - 3) & (np.mod(a / TAU * 96, 1) < .5)] = 2; out[np.abs(r - R * .30) < 1.6] = 2
    for sx in (-1, 1):
        for sy in (-1, 1):
            F = shell(x - sx * w * .405, (y - sy * d * .355) , d * .062, 7)
            for q, c in ((1, 2), (2, 3), (3, 6), (4, 2)): out[(F == q) & far] = c
    m = b < 20; out[m] = 7; run = np.where(np.minimum(i, w - 1 - i) < np.minimum(j, d - 1 - j), np.abs(y), np.abs(x)); u = np.mod(run, 26) - 13; W = np.hypot(u, b - 6); out[m & (W < 11)] = 0; out[m & (np.abs(W - 11) < 1.1)] = 4; out[m & (np.abs(W - 7) < .8)] = 5; out[m & (W < 3)] = 3; out[(b == 0) | (b == 1) | (b == 18) | (b == 19)] = 2; return out


def fan_(r, a): return np.where(r > .93, 2, np.where(r > .80, 1, np.where(r > .74, 2, np.where(r > .30, np.where(np.abs(np.mod(a / math.pi * 9, 1) - .5) < .22, 5, 0), np.where(r > .22, 2, 4)))))


def damask(P=36, Q=48):
    """silk for walls: a palmette in an ogee, twice, set over each other -> 0 ground 1 figure [P][Q], to be repeated"""
    i, j = np.meshgrid(np.arange(P), np.arange(Q), indexing='ij'); out = np.zeros((P, Q), int)
    for ou, ov in ((0, 0), (P // 2, Q // 2)):
        x = np.mod(i - ou + P // 2, P) - P // 2 + .5; y = np.mod(j - ov + Q // 2, Q) - Q // 2 + .5; f = P / 4 * (.5 + .5 * np.cos(TAU * y / Q)) + P / 4 * (1 - np.abs(y) / (Q / 2)); g = f - np.abs(x); out[(g > .2) & (g < 1.6)] = 1
        yy = y + Q * .20; r = np.hypot(x, yy); a = np.arctan2(x, yy); L = Q * .30 * (1 - .30 * (np.abs(a) / 1.7) ** 2); out[(np.abs(a) < 1.75) & (r < L) & (r > 2.6) & (np.abs(np.mod(a / 3.5 * 7 + .5, 1) - .5) < .30)] = 1; out[r < 1.9] = 1; out[(np.abs(x) < 1) & (yy < 0) & (yy > -Q * .14)] = 1
    return out


def sunset(w=60, h=40):
    """a picture in cubes: the sun going down behind a palm and the sea -> colours [w][h][3], h upwards"""
    i, j = np.meshgrid(np.arange(w), np.arange(h), indexing='ij'); t = j / h; stops = np.array([(255, 214, 120), (250, 150, 84), (222, 88, 92), (120, 56, 110), (52, 40, 92)], float); k = np.clip((t - .34) / .66, 0, 1) * 4; a = np.floor(k).astype(int).clip(0, 3); C = stops[a] + (stops[a + 1] - stops[a]) * (k - a)[..., None]; C = np.round(C / 9) * 9; s = np.hypot(i - w * .62, j - h * .44); C[s < h * .17] = (255, 238, 170); C[(s < h * .25) & (s >= h * .17)] = C[(s < h * .25) & (s >= h * .17)] * .5 + np.array((255, 200, 110)) * .5
    sea = t < .36; C[sea] = np.array((34, 74, 104)) + (t[sea] / .36)[:, None] * np.array((90, 40, 10)); g = np.random.default_rng(4).random((w, h)); C[sea & (np.abs(i - w * .62) < 3 + (h * .36 - j) * .5) & (g < .55)] = (255, 206, 120); C[sea & (g > .86)] = (70, 120, 140); bank = j < 5 + 3 * np.sin(i * .09 + .4); C[bank] = (74, 44, 52)
    x0 = w * .22; y0 = 4.; dark = (30, 22, 34)
    for q in np.linspace(0, 1, 90): X, Y = x0 + 6 * q * q, y0 + q * h * .62; C[int(X):int(X) + 2, int(Y)] = dark
    X, Y = x0 + 6, y0 + h * .62
    for an in (-2.9, -2.4, -1.75, -1.0, -.35, .25, .8):
        for q in np.linspace(0, 1, 60): L = 13 * q; px, py = X + math.cos(an + 1.57) * L * 1.1, Y + math.sin(an + 1.57 + .9) * L * .8 + 2.5 * q - 8.5 * q * q; a, b = int(px), int(py); C[max(a, 0):a + 1, max(b - 1, 0):b + 1] = dark
    return C.clip(0, 255).astype(np.uint8)


def ace(w=80, h=44):
    """a picture in cubes: an ace and a king of hearts, fanned on green"""
    i, j = np.meshgrid(np.arange(w) + .5, np.arange(h) + .5, indexing='ij'); C = np.zeros((w, h, 3), np.uint8); C[:] = (18, 74, 62); C[orn.near([(0, 0), (w, h)], w, h)[0] < 0] = 0; m = np.mod(i + j, 8) < 1; C[m] = (24, 88, 72)
    for cx, cy, a, red in ((w * .36, h * .5, .22, 0), (w * .62, h * .5, -.20, 1)):
        x, y = (i - cx) * math.cos(a) + (j - cy) * math.sin(a), -(i - cx) * math.sin(a) + (j - cy) * math.cos(a); card = (np.abs(x) < 12.5) & (np.abs(y) < 18); C[(np.abs(x) < 13.6) & (np.abs(y) < 19.1)] = (12, 40, 36); C[card] = (246, 238, 220); ink = (178, 30, 44) if red else (28, 24, 34); u, v = x / 6.5, y / 6.5
        if red: s = ((u * u + (v - .1) ** 2 - .62) ** 3 - u * u * (v - .1) ** 3 * 1.6) < 0
        else: s = (((u * u + (-v + .15) ** 2 - .55) ** 3 - u * u * (-v + .15) ** 3 * 1.6) < 0) | ((np.abs(u) < .14 + np.clip(-v - .85, 0, 1) * .8) & (v < -.2) & (v > -1.42))
        C[s & card] = ink
        for sx in (-1, 1): p = np.abs(x + 9.4 * sx) + np.abs(y - 14.2 * sx); C[(p < 2.2)] = ink
    return C


SHOW = dict(reef=((0x0e4a54, 0x0b3d46, 0x14223e, 0x101b32, 0xc8923e, 0x9fd8d0, 0xe0604a, 0xf4a080, 0x2a8a86, 0xf0e2c4), lambda: reef(252, 200)), whirl=((0x0e4a54, 0x14223e, 0xc8923e, 0xe0604a, 0x9fd8d0, 0x2a8a86, 0xf0e2c4, 0x0b1626), lambda: whirl(472, 352)), seas=((0x6d1524, 0x500e1b, 0x182446, 0x101934, 0xd9a24c, 0xb42a34, 0xe8785a, 0x14707a, 0x4fa88c, 0xf2e2c0, 0x9a6a30), lambda: seas(216, 192)), pond=((0x0d4650, 0x0a363f, 0x15606a, 0xdba850, 0xcc3f62, 0xee9aa2, 0xf6e6cc, 0x1d6a48, 0x55a06a, 0x9c2140, 0x111820), lambda: pond(512, 352)), runner=((0x0d4650, 0x0a2f38, 0xdba850, 0xf2e2c0, 0x9c2140, 0x15606a), lambda: runner(92, 304)), deco=((0x3a0f22, 0x240815, 0xd19a48, 0xf2e2c0, 0x9c2140, 0x6a1c34), lambda: deco(280, 88)), damask=((0xd8b880, 0xcba86c), lambda: np.tile(damask(), (4, 3))))
if __name__ == '__main__':
    import sys
    from PIL import Image
    ims = []
    for tones, f in SHOW.values(): a = f(); c = np.array([[(t >> s) & 255 for s in (16, 8, 0)] for t in tones], np.uint8)[a]; ims.append(Image.fromarray(c.transpose(1, 0, 2)).resize((a.shape[0] * 3, a.shape[1] * 3), 0))
    for a in (sunset(), ace()): ims.append(Image.fromarray(a.transpose(1, 0, 2)[::-1]).resize((a.shape[0] * 6, a.shape[1] * 6), 0))
    W = 1700; x = y = h = 0; O = Image.new('RGB', (W, 5600))
    for m in ims:
        if x + m.width > W: x = 0; y += h + 10; h = 0
        O.paste(m, (x, y)); x += m.width + 10; h = max(h, m.height)
    O.crop((0, 0, W, y + h)).save(sys.argv[1])
