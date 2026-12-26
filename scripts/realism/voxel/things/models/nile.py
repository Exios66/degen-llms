"""What stands about at the black pyramid: the tall obelisk, a board to put one's face through, signposts to the next houses."""
from vkit import *
sys.path.insert(0, HERE + '/..')
import glyphs
LIME = grain('stone #e6cb95', 'stone #dfc088', 'stone #ecd6a6', ax='y', n=12, thick=3, w=(6, 3, 2)); PALE = 'stone #f2e0b8'; FOOT = speck('stone #8d5f38', 'stone #83562f', w=(2, 1)); GILT = 'gold #e0b45a'; BLUE = 'lacquer #17409c'; INK = 'paint #3a2416'; RUST = 'paint #b23a18'


@thing('obelisk_tall', cell=.025, far='half')
def tall(v):
    """seven metres of limestone; a column of painted signs on every side, a gilt point"""
    for a, y0, y1, c in ((.75, 0, .20, FOOT), (.65, .20, .60, LIME), (.675, .60, .65, GILT), (.60, .65, .75, PALE)): v.box(-a, a, y0, y1, -a, a, c)
    h0, h1 = .75, 6.35; n = 7; step = (h1 - h0) / n; w = lambda i: .475 - .025 * i
    for i in range(n): a = w(i); v.box(-a, a, h0 + step * i, h0 + step * (i + 1), -a, a, LIME)
    k = 2; C = [glyphs.grown(glyphs.column(int(step * .94 / .025 / k), 60 + i), k) for i in range(n)]      # every step has its own signs, two cubes a dot
    for i, M in enumerate(C):
        a = w(i); y0 = h0 + step * i + .05; X, Y = np.nonzero(M)
        for r in range(4):
            with v.at(ry=90 * r): v.sdf(lambda x, y, z, M=M, y0=y0: M[np.clip(np.floor(x / .025 + M.shape[0] / 2).astype(int), 0, M.shape[0] - 1), np.clip(np.floor((y - y0) / .025).astype(int), 0, M.shape[1] - 1)] * ((np.abs(x) < M.shape[0] * .0125) & (y > y0) & (y < y0 + M.shape[1] * .025) & (z > a - .03)) > 0, (-.3, y0, a - .03), (.3, y0 + step, a + .01), BLUE if i % 2 == 0 else RUST, 'paint')
    v.box(-.35, .35, h1, h1 + .05, -.35, .35, GILT); m = 22
    for j in range(m): a = round(.30 * (1 - j / m) / .025) * .025; v.box(-max(a, .025), max(a, .025), h1 + .05 + j * .025, h1 + .075 + j * .025, -max(a, .025), max(a, .025), GILT)


@thing('board_pharaoh', cell=.0125, far='half')
def board(v):
    """a painted king in a robe of state with a hole for the face"""
    W = 'wood #5a3a22'; v.box(-.75, .75, .10, 2.05, -.025, .025, 'paint #17409c'); [v.box(s * .75, s * .80, 0, 2.10, -.05, .05, W) for s in (-1, 1)]; v.box(-.80, .80, 2.05, 2.10, -.05, .05, W); v.box(-.80, .80, .10, .15, -.05, .05, W); [v.box(s * .72, s * .83, 0, .05, -.30, .30, W) for s in (-1, 1)]
    G, C, R, T = 'gold #e0b45a', 'paint #f6e7c0', 'paint #b23a18', 'paint #17a5a0'; p = lambda pts, c: v.poly(pts, .025, .0375, c); hy = 1.62
    v.sdf(lambda x, y, z: (np.hypot(x, y - hy) < .40) & (np.mod(np.arctan2(x, y - hy) * 12 / pi, 1) < .5) & (z > .0126), (-.45, 1.2, 0), (.45, 2.05, .03), 'gold #b98a3a', 'paint')
    p([(-.44, .15), (.44, .15), (.30, 1.22), (-.30, 1.22)], C); p([(-.56, .62), (-.44, .58), (-.22, 1.10), (-.30, 1.24)], C); p([(.56, .62), (.44, .58), (.22, 1.10), (.30, 1.24)], C)
    for q in ([(-.10, .15), (.10, .15), (.07, .92), (-.07, .92)],): p(q, 'lacquer #17409c'); v.sdf(lambda x, y, z: (np.abs(x) < .10) & (y < .92) & (y > .15) & (np.mod(y, .15) < .05) & (z > .026), (-.12, .15, .025), (.12, .95, .0375), G, 'paint')
    v.sdf(lambda x, y, z: (np.hypot(x / .34, (y - 1.32) / .26) < 1) & (y < 1.34) & (z > .0126), (-.36, 1.05, .0125), (.36, 1.36, .0375), bands(lambda x, y, z: np.floor(np.hypot(x / .34, (y - 1.32) / .26) * 5) % 4, G, 'lacquer #17409c', 'paint #17a5a0', R)); v.box(-.30, .30, .92, .99, .025, .0375, G)
    # the striped cloth round the head, the hole, a gilt brow band
    v.sdf(lambda x, y, z: (np.abs(x) < .17 + .16 * np.clip((hy + .16 - y) / .42, 0, 1)) & (y > 1.20) & (np.hypot(x / .22, np.maximum(y - hy, 0) / .24) < 1.2), (-.36, 1.18, .025), (.36, 1.90, .05), bands(lambda x, y, z: np.floor(y / .0375) % 2, G, 'lacquer #17409c'))
    v.sdf(lambda x, y, z: np.hypot(x / .115, (y - hy) / .155) < 1, (-.2, 1.4, -.1), (.2, 1.85, .1), None, 'cut'); v.sdf(lambda x, y, z: (np.hypot(x / .135, (y - hy) / .175) < 1) & (np.hypot(x / .115, (y - hy) / .155) >= 1), (-.2, 1.4, -.0125), (.2, 1.85, .0625), G); v.box(-.025, .025, 1.80, 1.93, .05, .075, G); v.box(-.0125, .0125, 1.86, 1.9, .075, .0875, R)
    for s in (-1, 1): v.box(s * .54, s * .5625, .30, 1.10, .025, .05, G); v.ball(s * .55, 1.12, .035, .04, .05, .02, G)


for name_, lines_ in (('signpost_excalibur', ['Excalibur']), ('signpost_luxor', ['Luxor']), ('signpost_camels', ['No camels', 'past this', 'point'])): thing(name_, cell=.0125, far='half')(lambda v, l=lines_: sys.modules['vox_street'].signpost(*l)(v))


# ── inside the pyramid ──
LAPIS = 'lacquer #17409c'; TURQ = 'lacquer #18a49c'; REDDISH = 'lacquer #b43a1c'; SANDY = grain('stone #dfc088', 'stone #d6b67a', 'stone #e6cb98', ax='y', n=10, thick=2, w=(5, 3, 2)); GOLD2 = 'gold #e2b257'


@thing('pharaoh_seated', cell=.025, far='half')
def seated(v):
    """a king of stone on his throne, robed from the shoulders to the ankles, a striped cloth and a double crown; all gilt but the robe"""
    S = SANDY; v.box(-.75, .75, 0, .25, -.90, .95, FOOT); v.box(-.72, .72, .25, .30, -.87, .92, GILT); v.box(-.55, .55, .30, 1.25, -.80, .10, S); v.box(-.55, .55, 1.25, 1.85, -.80, -.62, S); v.box(-.57, .57, 1.20, 1.25, -.82, .12, GILT)
    for s in (-1, 1):
        for r, c in ((.44, LAPIS), (.36, GILT), (.30, REDDISH)): v.box(*sorted((s * .54, s * .5625)), .78 - r, .78 + r, -.36 - r * .85, -.36 + r * .85, c)
    v.box(-.40, .40, 1.25, 1.55, -.60, .50, S, r=.06)                                                                                        # lap
    v.box(-.40, .40, .42, 1.50, .28, .56, S, r=.05); [v.box(x - .0125, x + .0125, .42, 1.36, .545, .575, SHADE_) for x in np.arange(-.33, .34, .11)]; v.box(-.10, .10, .44, 1.40, .55, .585, LAPIS); [v.box(-.10, .10, y, y + .05, .575, .60, GILT) for y in np.arange(.50, 1.36, .15)]
    for s in (-1, 1): v.box(s * .07, s * .31, .30, .42, .30, .84, GOLD2, r=.04)
    v.box(-.42, .42, 1.48, 2.30, -.55, .02, S, r=.10); v.box(-.56, .56, 2.08, 2.36, -.52, 0, S, r=.10)
    for s in (-1, 1): v.tube([(s * .50, 2.22, -.25), (s * .54, 1.80, -.15), (s * .46, 1.62, .20)], (.14, .12, .12), S); v.box(s * .34, s * .54, 1.55, 1.64, .18, .46, GOLD2, r=.03); v.box(s * .40, s * .67, 1.90, 1.97, -.36, -.04, GILT, mode='paint')
    v.sdf(lambda x, y, z: (np.hypot(x / .46, (y - 2.36) / .42) < 1) & (y < 2.38) & (z > -.10), (-.5, 1.9, -.12), (.5, 2.40, .06), bands(lambda x, y, z: np.floor(np.hypot(x / .46, (y - 2.36) / .42) * 5) % 4, GILT, LAPIS, GILT, TURQ))
    v.ball(0, 2.62, -.22, .20, .24, .21, GOLD2, p=2.6); stripes = bands(lambda x, y, z: np.floor(y / .05) % 2, GILT, LAPIS)
    v.sdf(lambda x, y, z: (np.abs(x) < .24 + .14 * np.clip((2.80 - y) / .55, 0, 1)) & (z < -.16) & (z > -.50 + .1 * np.clip((y - 2.6) / .3, 0, 1)), (-.4, 2.18, -.55), (.4, 2.86, -.1), stripes); v.box(-.25, .25, 2.74, 2.86, -.45, .02, stripes, r=.04)
    for s in (-1, 1): v.box(s * .22, s * .36, 1.98, 2.55, -.24, .02, stripes); v.box(s * .05, s * .13, 2.64, 2.6875, -.03, .0125, 'paint #17130f'); v.box(s * .04, s * .15, 2.70, 2.725, -.03, .02, LAPIS)
    v.box(-.03, .03, 2.52, 2.64, -.04, .05, GOLD2); v.box(-.075, .075, 2.4625, 2.4875, -.04, .0125, REDDISH); v.box(-.04, .04, 2.12, 2.42, -.06, .04, LAPIS)
    v.lathe([(.24, 2.86), (.27, 3.05), (.24, 3.06)], 0, -.22, REDDISH); v.lathe([(.19, 3.02), (.20, 3.25), (.13, 3.50), (.075, 3.56), (.09, 3.64), (.05, 3.70)], 0, -.22, 'porcelain #f4ead2'); v.box(-.03, .03, 2.84, 3.04, -.02, .06, GILT); v.box(-.05, .05, 2.98, 3.06, .02, .08, GILT)


SHADE_ = 'stone #bd9c62'


@thing('sarcophagus', cell=.0125, far='half')
def coffin(v):
    """an upright painted coffin, ajar by nobody: gold face, striped cloth, folded wings, bands of signs"""
    v.box(-.42, .42, 0, .12, -.32, .32, FOOT); v.box(-.40, .40, .12, .15, -.30, .30, GILT); w = lambda y: np.interp(y, (.15, .30, 1.30, 1.62, 1.72, 1.84, 2.10, 2.18), (.24, .27, .36, .37, .28, .26, .24, .14))
    body = lambda g: (lambda x, y, z: (np.abs(x) / (w(y) + g)) ** 3 + (np.abs(z) / (.22 + g)) ** 3 < 1)
    v.sdf(body(0), (-.42, .15, -.26), (.42, 2.18, .26), bands(lambda x, y, z: np.where(np.abs(np.abs(x) - .10) < .0145, 0, np.where(np.abs(x) < .10, 1, np.where(np.mod(y, .20) < .025, 0, 2 + np.floor(y / .20) % 3))), GILT, 'paint #f2e4bc', LAPIS, TURQ, REDDISH))
    M = glyphs.grown(glyphs.column(80, 91, 2), 1); v.sdf(lambda x, y, z: (M[np.clip(np.floor(x / .0125 + 4.5).astype(int), 0, 8), np.clip(np.floor((y - .20) / .0125).astype(int), 0, 79)] > 0) & (np.abs(x) < .056) & (y > .20) & (y < 1.20) & (z > .15), (-.06, .20, .15), (.06, 1.20, .25), 'paint #3a2416', 'paint')
    v.sdf(lambda x, y, z: body(.02)(x, y, z) & (z > .05) & (np.abs(x) > .02) & (y < 1.52 - .30 * np.abs(x)) & (y > 1.24 + .25 * np.abs(x)), (-.42, 1.2, .05), (.42, 1.56, .27), bands(lambda x, y, z: np.floor((y + .3 * np.abs(x)) / .05) % 3, GILT, LAPIS, REDDISH)); v.ball(0, 1.40, .24, .05, .05, .03, REDDISH)
    stripes = bands(lambda x, y, z: np.floor(y / .0375) % 2, GILT, LAPIS); v.sdf(lambda x, y, z: body(.025)(x, y, z) & (y > 1.62), (-.42, 1.62, -.26), (.42, 2.21, .27), stripes); v.ball(0, 1.92, .15, .135, .17, .13, GOLD2, p=2.5); v.box(-.02, .02, 1.60, 1.76, .19, .245, LAPIS)
    for s in (-1, 1): v.box(s * .035, s * .095, 1.9375, 1.9625, .24, .2875, 'paint #17130f'); v.box(s * .03, s * .105, 1.9875, 2.0, .24, .2875, LAPIS); v.box(s * .10, s * .22, 1.45, 1.51, .22, .27, GOLD2)
    v.box(-.045, .045, 1.825, 1.8375, .25, .2875, REDDISH); v.box(-.0125, .0125, 1.87, 1.95, .26, .30, GOLD2); v.box(-.02, .02, 2.02, 2.14, .20, .27, GILT)


@thing('croc_shades', cell=.025, far='half')
def croc(v):
    """a crocodile with dark glasses and a paper hat, half in the water; its back lies at 0"""
    G = bands(lambda x, y, z: (np.floor(x / .10) + np.floor(z / .10)) % 2, 'lacquer #4f8f3e', 'lacquer #447f36'); B = 'lacquer #e6d48a'; D = 'lacquer #2f5f28'
    v.ball(0, .02, -.25, .36, .24, .80, G, p=2.4); v.tube([(0, 0, -.85), (.16, -.02, -1.35), (-.06, -.04, -1.80)], (.24, .15, .05), G); v.ball(0, .16, .60, .27, .20, .30, G, p=2.6); v.box(-.19, .19, .10, .24, .75, 1.42, G, r=.05); v.box(-.18, .18, -.02, .06, .72, 1.38, B, r=.03); v.ball(0, .24, 1.33, .15, .08, .10, G); v.box(-.16, .16, .06, .10, .74, 1.38, 'lacquer #7a1f22')
    for s in (-1, 1): [v.box(s * .14, s * .17, .04, .10, z, z + .035, 'porcelain #fff8e6') for z in np.arange(.80, 1.36, .10)]; v.box(s * .03, s * .21, .30, .43, .62, .72, 'lacquer #101116'); v.box(s * .20, s * .27, .36, .40, .40, .70, 'lacquer #101116'); v.box(s * .28, s * .48, -.08, .04, .05, .32, G, r=.03)
    v.box(-.03, .03, .38, .41, .66, .72, 'lacquer #101116'); [v.box(-.04, .04, .22, .32 - .02 * abs(i - 3), -.85 + .18 * i, -.75 + .18 * i, D) for i in range(8)]; [v.box(s * .15 - .03, s * .15 + .03, .18, .26, -.78 + .18 * i, -.70 + .18 * i, D) for s in (-1, 1) for i in range(6)]
    for i in range(12): r = .12 * (1 - i / 12) + .01; v.cyl(0, .50, .34 + i * .03, .37 + i * .03, r, c=('lacquer #e0408a', 'lacquer #f4c23a')[(i // 2) % 2])
    v.ball(0, .73, .50, .04, .04, .04, 'soft #fff0b0')


@thing('royal_barge', cell=.025, far='half')
def barge(v):
    """a papyrus boat with lotus ends, an awning on gilt posts, a throne and a cat upon it, two oars; the water stands at 0"""
    R = grain('cloth #dcb768', 'cloth #cfa857', 'cloth #e6c67c', ax='x', n=14, thick=1, w=(4, 3, 2)); L = 2.05
    rise = lambda x: .50 * (np.abs(x) / L) ** 3.2; half = lambda x: .62 * np.sqrt(np.clip(1 - (np.abs(x) / (L + .05)) ** 2.6, 0, 1)); v.sdf(lambda x, y, z: ((y - rise(x) - .10) / .34) ** 2 + (z / np.maximum(half(x), .02)) ** 2 < 1, (-L - .1, -.30, -.7), (L + .1, 1.0, .7), R); v.sdf(lambda x, y, z: (y > .14 + rise(x) * .8) & (np.abs(z) < half(x) - .12) & (np.abs(x) < 1.55), (-1.6, .10, -.6), (1.6, 1.0, .6), None, 'cut'); v.box(-1.45, 1.45, .10, .15, -.46, .46, OAKISH)
    for x in np.arange(-1.6, 1.61, .40): v.sdf(lambda X, y, z, x=x: (np.abs(X - x) < .026) & (((y - rise(X) - .10) / .36) ** 2 + (z / np.maximum(half(X) + .02, .02)) ** 2 < 1) & (y < rise(X) + .30) & (((y - rise(X) - .10) / .30) ** 2 + (z / np.maximum(half(X) - .05, .02)) ** 2 > 1), (x - .05, -.32, -.7), (x + .05, .9, .7), LAPIS if round(x * 10) % 8 == 0 else REDDISH)
    for s in (-1, 1):
        v.tube([(s * 1.85, .38, 0), (s * 2.18, .80, 0), (s * 2.16, 1.25, 0), (s * 1.98, 1.42, 0)], (.17, .12, .09, .07), R, n=22); v.ball(s * 1.86, 1.42, 0, .16, .10, .11, TURQ); v.poly([(s * 1.92, 1.32), (s * 1.92, 1.54), (s * 1.62, 1.66), (s * 1.72, 1.42), (s * 1.60, 1.24)], -.09, .09, bands(lambda x, y, z: np.floor(np.arctan2(y - 1.42, np.abs(x) - 1.95) * 6) % 3, LAPIS, GILT, TURQ))
    for x in (-1.0, .55):
        for z in (-.40, .40): v.box(x - .03, x + .03, .15, 1.72, z - .03, z + .03, GILT); v.box(x - .05, x + .05, 1.58, 1.72, z - .05, z + .05, TURQ)
    v.box(-1.15, .70, 1.72, 1.80, -.55, .55, REDDISH); v.box(-1.18, .73, 1.76, 1.80, -.58, .58, GILT); v.sdf(lambda x, y, z: ((np.abs(z) > .52) | (x < -1.10) | (x > .65)) & (y > 1.60 + .07 * (np.abs(np.mod((x + z) / .20, 1) - .5) * 2)), (-1.15, 1.58, -.55), (.70, 1.74, .55), bands(lambda x, y, z: np.floor((x + z) / .20) % 2, 'cloth #f6e7c0', LAPIS))
    v.box(-.62, -.10, .15, .55, -.24, .24, GILT); v.box(-.60, -.12, .55, .62, -.22, .22, 'velvet #b3202c'); v.box(-.68, -.58, .15, 1.20, -.24, .24, GILT); v.box(-.58, -.56, .62, 1.10, -.18, .18, LAPIS)
    K = 'lacquer #1a1a20'; v.lathe([(.11, .62), (.12, .70), (.075, .86), (.06, .92)], -.34, 0, K); v.ball(-.31, .98, 0, .08, .07, .07, K); [v.box(-.33, -.29, 1.03, 1.09, s * .025, s * .065, K) for s in (-1, 1)]; [v.box(-.245, -.225, .975, .995, s * .015, s * .045, 'soft #ffe27a') for s in (-1, 1)]; v.lathe([(.07, .88), (.07, .905)], -.33, 0, GILT); v.tube([(-.42, .64, .05), (-.40, .64, .16), (-.26, .64, .18)], .022, K); [v.box(-.27, -.23, .62, .80, s * .02, s * .06, K) for s in (-1, 1)]
    for s in (-1, 1): v.tube([(.95, .62, s * .30), (1.35, .10, s * .95)], .03, 'wood #6a4527'); v.poly([(1.28, .20), (1.42, .20), (1.62, -.16), (1.48, -.20)], s * .92 - .02, s * .92 + .02, LAPIS)
    v.lathe([(.07, .15), (.12, .25), (.12, .42), (.06, .52), (.08, .56)], 1.10, 0, REDDISH); v.lathe([(.125, .30), (.125, .34)], 1.10, 0, GILT)


OAKISH = grain('wood #7a5230', 'wood #87603a', ax='x', n=12, thick=2)


@thing('majlis', cell=.025, far='half')
def majlis(v):
    """low seats round a brass tray with a pot of tea, under a striped cloth on four poles, open to the south"""
    C = bands(lambda x, y, z: np.floor((x + 8) / .15) % 4, 'velvet #a8242c', 'cloth #f0d9a0', 'velvet #1d4a8c', 'cloth #f0d9a0'); v.box(-2.1, 2.1, 0, .025, -1.05, 1.05, bands(lambda x, y, z: np.where((np.abs(x) > 1.95) | (np.abs(z) > .92), 1, np.where((np.abs(np.mod(x + 8, .5) - .25) + np.abs(np.mod(z + 8, .5) - .25)) < .14, 2, 0)), 'velvet #8c1f26', 'cloth #e6c070', 'velvet #1d4a8c'))
    for q in ((-1.9, 1.9, -.95, -.45), (-1.9, -1.4, -.45, .75), (1.4, 1.9, -.45, .75)): v.box(q[0], q[1], .025, .30, q[2], q[3], C, r=.05)
    v.box(-1.9, 1.9, .30, .72, -.97, -.80, C, r=.05)
    for i, x in enumerate((-1.55, -.95, -.32, .32, .95, 1.55)): v.box(x - .19, x + .19, .31, .66, -.80, -.66, ('velvet #e2a62c', 'velvet #18807a', 'velvet #b43a1c')[i % 3], r=.05)
    for x in (-2.0, 2.0):
        for z in (-1.0, .95): v.box(x - .035, x + .035, 0, 2.25 if z < 0 else 2.05, z - .035, z + .035, 'wood #5a3520'); v.ball(x, 2.30 if z < 0 else 2.10, z, .06, .06, .06, GILT)
    v.sdf(lambda x, y, z: np.abs(y - (2.18 - .10 * (z + 1.0) - .10 * (1 - (x / 2.05) ** 2) * (1 - (z / 1.05) ** 2))) < .027, (-2.08, 1.8, -1.06), (2.08, 2.25, 1.02), C); v.sdf(lambda x, y, z: (y < 2.0) & (y > 1.84 + .06 * (np.abs(np.mod(x / .20, 1) - .5) * 2)), (-2.08, 1.80, .98), (2.08, 2.0, 1.03), 'velvet #a8242c'); v.box(-2.08, 2.08, 1.985, 2.01, .975, 1.04, GILT)
    v.lathe([(.30, .025), (.26, .10), (.26, .30), (.42, .34), (.42, .3625)], 0, .20, 'wood #5a3520'); v.lathe([(.40, .3625), (.40, .375)], 0, .20, GILT); v.lathe([(.06, .375), (.10, .43), (.10, .52), (.05, .60), (.02, .66)], 0, .16, GILT); v.tube([(.09, .47, .16), (.18, .52, .16), (.21, .60, .16)], .018, GILT); [v.lathe([(.025, .375), (.033, .45)], .24 * math.cos(a), .20 + .24 * math.sin(a), 'lacquer #1a8a5a') for a in (.5, 1.5, 2.6, 4.2, 5.3)]


@thing('fallen_king', cell=.025, far='half')
def fallen(v):
    """what is left of a giant: the head with its striped cloth lying askew, a foot on a plinth"""
    with v.at(-.55, .72, 0, rz=-24, ry=14):
        v.ball(0, .0, 0, .56, .68, .54, SANDY, p=2.7); v.sdf(lambda x, y, z: (np.abs(x) < .64 + .20 * np.clip((.35 - y) / .9, 0, 1)) & (z < .12) & (y > -.70) & (np.hypot(x / .78, np.maximum(y - .1, 0) / .72) < 1), (-.9, -.72, -.55), (.9, .85, .12), bands(lambda x, y, z: np.floor(y / .10) % 2, 'stone #cfae72', 'stone #e8cf9c'))
        for s in (-1, 1): v.box(s * .14, s * .38, .06, .15, .44, .54, SHADE_); v.box(s * .12, s * .42, .20, .25, .42, .56, SANDY)
        v.box(-.09, .09, -.22, .12, .48, .66, SANDY, r=.03); v.box(-.20, .20, -.37, -.33, .44, .56, SHADE_)
    v.box(.75, 1.75, 0, .25, -.55, .60, FOOT); v.box(.78, 1.72, .25, .30, -.52, .57, SANDY); v.box(.98, 1.50, .30, .58, -.35, .45, SANDY, r=.08); v.lathe([(.23, .5), (.21, .95), (.23, 1.12)], 1.24, -.14, SANDY); v.sdf(lambda x, y, z: y > 1.02 + .10 * np.sin(x * 14) + .06 * np.cos(z * 17), (1.0, .9, -.4), (1.5, 1.2, .15), None, 'cut'); [v.box(1.0 + .10 * i, 1.08 + .10 * i, .30, .42, .42, .54 - .03 * i, SANDY) for i in range(5)]
    v.box(-.40, .22, .10, .42, .72, .78, 'gold #c89a4a'); v.box(-.36, .18, .14, .38, .775, .79, 'paint #2a2118')


@thing('lotus_pads', cell=.0125, far='half', third=1)
def pads(v):
    """leaves, three blossoms and tall reeds; the water stands at 0"""
    for x, z, r, a in ((-.30, .10, .24, 0), (.20, .25, .20, 2), (.05, -.22, .26, 4), (.42, -.12, .17, 1), (-.10, .45, .15, 3)): v.sdf(lambda X, y, Z, x=x, z=z, r=r, a=a: (np.hypot(X - x, Z - z) < r) & ~((np.abs(np.mod(np.arctan2(X - x, Z - z) - a, tau) - .2) < .2)), (x - r, 0, z - r), (x + r, .0125, z + r), speck('leaf #2f8a4a', 'leaf #3a9a56', w=(2, 1)))
    for x, z, y, c in ((-.22, .16, .12, 'petal #f4a8c8'), (.14, -.12, .20, 'petal #a8c0f8'), (.34, .18, .10, 'petal #fff0f4')):
        v.box(x - .0125, x + .0125, 0, y, z - .0125, z + .0125, 'leaf #2f7a40')
        for k in range(10): a = tau * k / 10; r = .055 if k % 2 else .085; v.tube([(x, y, z), (x + r * math.sin(a), y + .05, z + r * math.cos(a)), (x + r * 1.25 * math.sin(a), y + .12, z + r * 1.25 * math.cos(a))], (.022, .028, .010), c)
        v.ball(x, y + .035, z, .03, .03, .03, 'petal #f2c23e')
    for i in range(13): x, z = -.42 + .075 * (i % 5) + .02 * (i % 3), -.42 + .06 * (i // 5) + .02 * (i % 2); h = .75 + .45 * ((i * 7) % 5) / 5; lean = .10 * math.sin(i * 2.1); v.tube([(x, 0, z), (x + lean * .4, h * .6, z), (x + lean, h, z)], .012, 'leaf #4a8a3a'); v.tube([(x + lean, h, z), (x + lean * 1.1, h + .12, z)], .03, 'cloth #9a6a34') if i % 3 else [v.line([(x + lean, h, z), (x + lean + .11 * math.sin(tau * k / 7), h + .10, z + .11 * math.cos(tau * k / 7))], 'leaf #7ab04a') for k in range(7)]


@thing('gift_stall_nile', cell=.025, far='half')
def gifts(v):
    """a stall with a blue and gold awning: scarabs, small pyramids, cats, scrolls; its name on a board"""
    W = grain('wood #7a4a28', 'wood #874f2c', 'wood #6c4022', ax='y', n=14, thick=2); v.box(-2.0, 2.0, 0, .85, .45, .75, W); v.box(-2.05, 2.05, .85, .925, .38, .82, 'wood #5a3520'); v.box(-1.9, 1.9, .12, .72, .75, .775, LAPIS); [v.box(-1.95 + .975 * i - .03, -1.95 + .975 * i + .03, .06, .80, .75, .80, GILT) for i in range(5)]
    v.box(-2.0, 2.0, 0, 2.3, -.75, -.65, W); [v.box(-1.95, 1.95, y, y + .05, -.65, -.38, 'wood #5a3520') for y in (.95, 1.40, 1.85)]; [v.box(s * 1.95, s * 2.03, 0, 2.35, z, z + .08, GILT) for s in (-1, 1) for z in (-.72, .70)]
    v.sdf(lambda x, y, z: np.abs(y - (2.62 - .28 * (z + .8) / 1.9)) < .03, (-2.15, 2.2, -.85), (2.15, 2.70, 1.12), bands(lambda x, y, z: np.floor((x + 9) / .30) % 2, LAPIS, 'cloth #f0cc74')); v.sdf(lambda x, y, z: y > 2.16 + .08 * (np.abs(np.mod(x / .30, 1) - .5) * 2) ** 2, (-2.15, 2.14, 1.07), (2.15, 2.34, 1.12), bands(lambda x, y, z: np.floor((x + 9) / .30) % 2, LAPIS, 'cloth #f0cc74')); v.box(-2.15, 2.15, 2.31, 2.35, 1.07, 1.14, GILT)
    for i in range(12):
        x = -1.80 + .325 * i; k = i % 4; c = (GILT, TURQ, 'lacquer #15161c', REDDISH)[k]
        for y in (1.0, 1.45, 1.90):
            if (i + round(y * 10)) % 3 == 0: [v.box(x - .11 + .02 * j, x + .11 - .02 * j, y + .03 * j, y + .03 + .03 * j, -.60 + .02 * j, -.42 - .01 * j, c) for j in range(5)]
            elif (i + round(y * 10)) % 3 == 1: v.lathe([(.06, y), (.09, y + .08), (.05, y + .20), (.07, y + .24)], x, -.52, c)
            else: v.box(x - .05, x + .05, y, y + .14, -.56, -.46, 'lacquer #15161c'); v.box(x - .04, x + .04, y + .14, y + .22, -.54, -.44, 'lacquer #15161c'); [v.box(x + s * .02, x + s * .04, y + .22, y + .26, -.50, -.47, 'lacquer #15161c') for s in (-1, 1)]; v.box(x - .05, x + .05, y + .12, y + .145, -.565, -.45, GILT)
        [v.box(x - .10 + .025 * j, x + .10 - .025 * j, .925 + .04 * j, .965 + .04 * j, .50 + .025 * j, .70 - .025 * j, c) for j in range(4)] if i % 2 else v.ball(x, .95, .60, .08, .05, .10, c)


@thing('inclinator', cell=.025, far='half')
def lift(v):
    """a lift car on a slanting rail: brass ribs, glass, a lamp in its roof"""
    v.box(-.75, .75, 0, .12, -.55, .55, 'gold #b98a3a'); v.box(-.70, .70, .12, .16, -.50, .50, 'velvet #8c1f26'); v.box(-.75, .75, 2.15, 2.30, -.55, .55, 'gold #b98a3a'); v.box(-.60, .60, 2.30, 2.40, -.42, .42, GILT); v.box(-.45, .45, 2.12, 2.15, -.32, .32, 'glow #ffdc9a'); [v.box(x - .03, x + .03, .16, 2.15, z - .03, z + .03, GILT) for x in (-.70, 0, .70) for z in (-.50, .50)]; [v.box(-.70, .70, .85, .90, z - .03, z + .03, GILT) for z in (-.50, .50)]; v.box(-.75, -.70, .16, 2.15, -.50, .50, LAPIS); v.box(.70, .75, .16, 2.15, -.50, .50, LAPIS)
