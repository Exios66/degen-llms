"""What stands about at the pool clubs: stools for the bars in the shade, lanterns of paper, the crown of the old banyan, a massage bench, a post of mist, boards."""
import numpy as np
from vkit import *

TEAK, DARK, LINEN, BRASS, TURQ = 'wood #9a683e', 'wood #5b3a23', 'cloth #f2ecdf', 'gold #d8b063', 'mosaic'


@thing('club_stool', cell=.0125, far='half')
def club_stool(v):
    """a low stool without a back, its seat at .53"""
    c = 'cloth #ffffff dye'; v.lathe([(.16, .4375), (.19, .45), (.19, .4875)], c=TEAK); v.lathe([(.18, .4875), (.195, .50), (.185, .525), (.15, .5375)], c=c); v.cyl(0, 0, .4875, .50, .20, c=BRASS)
    for a in range(4):
        t = a * pi / 2 + pi / 4; v.tube([(math.cos(t) * .13, .44, math.sin(t) * .13), (math.cos(t) * .20, 0, math.sin(t) * .20)], .017, TEAK)
    v.ring(.165, .009, 0, .20, 0, BRASS)


def lantern(v, P, h):
    """paper on hoops, dark caps, a tassel; hangs from (0, 0, 0)"""
    y = lambda q: q - h; v.lathe([(r, y(q)) for r, q in P], c=bands(lambda X, Y, Z: (np.mod(np.floor((Y + 9) / .0125), 6) < 1).astype(int), 'soft #ffffff dye', 'soft #c9bfb0 dye'))
    a, b = P[0], P[-1]; v.cyl(0, 0, y(a[1]) - .025, y(a[1]), a[0] + .02, c=DARK); v.cyl(0, 0, y(b[1]), y(b[1]) + .025, b[0] + .02, c=DARK); v.lathe([(.012, y(a[1]) - .15), (.028, y(a[1]) - .10), (.02, y(a[1]) - .025)], c='cloth #b3262e')
@thing('lantern_globe', cell=.0125, hang=True, far='half', third=1)
def lantern_globe(v): lantern(v, [(.08, 0), (.17, .05), (.225, .12), (.24, .19), (.225, .26), (.17, .33), (.08, .38)], .405)
@thing('lantern_tall', cell=.0125, hang=True, far='half', third=1)
def lantern_tall(v): lantern(v, [(.09, 0), (.145, .05), (.165, .16), (.17, .27), (.165, .38), (.145, .49), (.09, .54)], .565)


@thing('banyan_crown', cell=.05, seed=18, far='half', tidy=3)
def banyan_crown(v):
    """a broad flat crown, 6.6 by 4.8 and two metres thick, in clouds of leaves; y counts from the ground"""
    g = v.rng; G = ('leaf #245a2e', 'leaf #2f6d37', 'leaf #3f8342', 'leaf #57994c', 'leaf #74ae58')
    for i in range(46):
        a = i * 2.39996; q = math.sqrt((i + .5) / 46); x, z = math.cos(a) * q * 2.75, math.sin(a) * q * 1.95; y = 4.35 + (1 - q * q) * 1.15 + g.uniform(-.12, .14); r = g.uniform(.55, .78); n = int(270 * r * r); v.ball(x, y - .05, z, r * .80, r * .42, r * .80, speck(G[0], G[1], w=(3, 1)), mode='under')
        D = g.normal(size=(n, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = D[(D[:, 1] > -.55)]
        for d in D:
            c = np.array([x, y, z]) + d * (r, r * .58, r) * g.uniform(.86, 1.06); t = int(np.clip(1.6 + 1.9 * d[1] + g.normal() * .8, 0, 4)); w = np.cross(d, (0, 1, 0)); w = w / (np.linalg.norm(w) + 1e-6); e = np.cross(w, d); f = w * g.uniform(-1, 1) + e * g.uniform(-1, .3); f /= np.linalg.norm(f) + 1e-6; v.line([c - f * .055, c + f * .055], G[t]); g.random() < .5 and v.line([c, c + w * .05], G[t])
    for i in range(16):      # what hangs over the edge
        a = i * tau / 16 + .2; x, z = math.cos(a) * 2.9, math.sin(a) * 2.05; k = g.uniform(.35, .8); v.line([(x, 4.35, z), (x * 1.03, 4.35 - k, z * 1.03)], G[1 + i % 3])


@thing('massage_bed', cell=.0125, far='half')
def massage_bed(v):
    """a bench of teak with a mattress; somebody sleeps on it face down under a towel, warm stones on the back; a small table beside it"""
    for s in (-1, 1): v.box(s * .36, s * .42, 0, .50, -.86, -.80, DARK); v.box(s * .36, s * .42, 0, .50, .80, .86, DARK)
    v.box(-.42, .42, .40, .50, -.92, .92, TEAK); v.box(-.36, .36, .12, .15, -.80, .80, TEAK); v.box(-.45, .45, .50, .62, -.98, .98, LINEN, r=.04); [v.cyl(x, .60, .15, .27, .07, c='cloth #2a9d9f') for x in (-.2, 0, .2)]
    skin = 'skin #d9a27c'; v.ball(0, .70, .06, .235, .13, .42, skin, p=2.6); v.ball(0, .70, -.36, .29, .115, .15, skin, p=2.4)
    for s in (-1, 1): v.tube([(s * .27, .70, -.36), (s * .37, .67, -.12), (s * .34, .66, .16)], .05, skin); v.tube([(s * .11, .69, .40), (s * .12, .67, .72), (s * .13, .66, .88)], [.075, .055, .045], skin); v.ball(s * .13, .665, .95, .04, .045, .06, skin)
    v.ball(0, .73, -.66, .13, .12, .15, 'matt #4a2f1f'); v.ring(.13, .045, 0, .645, -.66, LINEN); v.sdf(lambda x, y, z: (np.abs(z - .20) < .68) & ((x / np.interp(z, (-.48, -.36, .1, .88), (.38, .43, .35, .28))) ** 2 + ((y - .62) / np.interp(z, (-.48, -.3, .1, .45, .88), (.20, .245, .235, .235, .19))) ** 2 < 1) & (y > .62), (-.44, .62, -.48), (.44, .88, .88), bands(lambda x, y, z: ((np.abs(z - .72) < .02) | (np.abs(z + .36) < .02)).astype(int), 'cloth #2a9d9f', LINEN))
    for i in range(3): v.ball(0, .868, .16 - .14 * i, .05, .026, .042, 'lacquer #2b2b31')
    v.box(.62, .98, .44, .475, -.78, -.42, TEAK); [v.box(.66 + a, .69 + a, 0, .44, -.74 + b, -.71 + b, DARK) for a in (0, .25) for b in (0, .25)]; v.lathe([(.05, .475), (.11, .54), (.115, .5625)], .80, -.60, BRASS, hole=[(0, .475), (0, .50), (.09, .5625)]); [v.ball(.80 + .045 * math.cos(a), .56, -.60 + .045 * math.sin(a), .034, c='petal #ec7aa0') for a in (0, 2.1, 4.2)]


@thing('mist_post', cell=.0125, far='half', tidy=2, third=1)
def mist_post(v):
    v.lathe([(.22, 0), (.22, .05), (.10, .10), (.045, .22), (.0375, 2.30), (.06, 2.32), (.06, 2.38), (.02, 2.45)], c=BRASS); [v.cyl(0, 0, y, y + .025, .055, c=BRASS) for y in (.60, 1.2, 1.8)]
    for i in range(3): a = i * tau / 3 + .4; c, s = math.cos(a), math.sin(a); v.tube([(0, 2.12, 0), (c * .18, 2.40, s * .18), (c * .42, 2.44, s * .42), (c * .58, 2.30, s * .58)], .016, BRASS, n=16); v.lathe([(.05, 2.18), (.035, 2.25), (.018, 2.31)], c * .58, s * .58, 'lacquer #2a9d9f')


def fronts(v, n):
    """of the sharp parts from the n-th on only what looks to the front stays: letters without sides and backs, a third of the triangles"""
    for q in v.g.parts[n:]:
        L = np.cumsum([0] + [len(f) for f in q.f]); keep = [i for i, f in enumerate(q.f) if np.cross(q.v[f[1]] - q.v[f[0]], q.v[f[2]] - q.v[f[0]])[1] < 0 and abs(np.ptp(q.v[list(f)][:, 1])) < 1e-4]
        if not keep: continue
        at = np.concatenate([np.arange(L[i], L[i + 1]) for i in keep]); q.uv = q.uv[at] if q.uv is not None and len(q.uv) == L[-1] else q.uv; q.c = q.c[at] if np.ndim(q.c) > 1 and len(q.c) == L[-1] else q.c; q.f = [q.f[i] for i in keep]


def board(title, lines, c='#7fd8d2', size=.11):
    """a slate in a frame of teak on two legs, its words large enough to be read in passing"""
    def f(v):
        for s in (-1, 1): v.box(s * .52, s * .5825, 0, 1.70, -.03, .03, TEAK); v.box(s * .50, s * .60, 0, .05, -.20, .20, DARK); v.box(s * .51, s * .5925, 1.70, 1.75, -.04, .04, BRASS)
        v.box(-.52, .52, .50, 1.65, -.025, .025, 'paint #1d2a2c'); [v.box(-.52, .52, y, y + .05, -.05, .05, TEAK) for y in (.45, 1.65)]      # as thick as the far level makes it, or its words drown
        n = len(v.g.parts); v.g.lo = True
        v.g.text(title, .19, .004, 'marc', at=(0, -.0290, 1.475), r=(90, 0, 0), m='plain', c=c); v.g.quad(.74, .008, None, (0, -.0280, 1.345), (90, 0, 0), m='plain', c=c)
        for i, t in enumerate(lines): v.g.text(t, size, .004, 'figb', at=(0, -.0290, 1.21 - i * .185), r=(90, 0, 0), m='plain', c='#f6ead2')
        v.g.lo = False; fronts(v, n)
    return f
for n_, t_, l_, c_, s_ in (('board_tubs', 'Hot Tubs', ['99 degrees', 'All day', 'Every day', 'Ask Hal why'], '#7fd8d2', .125), ('board_happy', '7:40 pm', ['Happy hour, held over', 'by popular demand', 'Do not adjust', 'your watch'], '#ffb0c8', .092)): thing(n_, cell=.0125, seed=5, far='half', tidy=3)(board(t_, l_, c_, s_))


# ── the day club ──
@thing('shell_sofa', cell=.025, far='half')
def shell_sofa(v):
    """a round seat in an open shell, its cushion at .47; the shell takes the dye"""
    v.lathe([(.98, 0), (1.05, .05), (1.08, .20), (1.04, .30)], c='lacquer #f4ead8'); v.cyl(0, 0, .15, .175, 1.09, c=BRASS); v.lathe([(1.0, .30), (1.0, .425), (.95, .475)], c=LINEN)
    def rib(x, y, z): return np.cos(np.arctan2(x, y - .18) * 11)
    def f(x, y, z):      # a fan leaning back: rim in scallops, deep furrows
        t = (z + .42) * math.cos(.30) + (y - .30) * math.sin(.30); q = -(z + .42) * math.sin(.30) + (y - .30) * math.cos(.30); r = np.hypot(x, q); w = np.arctan2(x, q); edge = 1.40 - .16 * np.abs(w) ** 1.5 + .06 * np.cos(w * 11); bow = -.18 + .30 * (r / 1.4) ** 2 * (1 - .1 * np.abs(w)); return (q > -.05) & (r < edge) & (np.abs(w) < 1.35) & (np.abs(t + .10 - bow + .035 * np.cos(w * 11)) < .05)
    v.sdf(f, (-1.35, .30, -1.2), (1.35, 1.85, .4), bands(lambda x, y, z: (rib(x, y, z) > .72).astype(int), 'lacquer #ffffff dye', 'lacquer #e2d4bc dye'))
    for x, r, c in ((-.52, 25, 'cloth #e2b357'), (0, 0, LINEN), (.52, -25, 'cloth #2a9d9f')):
        with v.at(x, .68, -.36, rx=-24, ry=r): v.ball(0, 0, 0, .24, .21, .09, c, p=3.2)
    v.lathe([(.09, .475), (.13, .70), (.14, .725)], .58, .42, 'chrome #d2d6da', hole=[(0, .475), (0, .55), (.11, .725)]); v.cyl(.58, .42, .60, .80, .05, c='lacquer #1f5a3a'); v.cyl(.58, .42, .80, .92, .022, c=BRASS)


@thing('party_cannon', cell=.0125, far='half')
def party_cannon(v):
    """a fat striped barrel on a cradle, aimed over the floor to +z"""
    v.box(-.35, .35, 0, .28, -.35, .35, 'paint #2a2030', r=.03); v.box(-.36, .36, .10, .14, -.36, .36, BRASS); [v.box(s * .28, s * .34, .28, .80, -.14, .14, BRASS) for s in (-1, 1)]
    with v.at(0, .70, 0, rx=42): v.lathe([(.10, -.32), (.20, -.28), (.22, 0), (.18, .50), (.24, .60), (.24, .66)], c=bands(lambda x, y, z: (np.mod((y + 1) / .11, 2) < .7).astype(int), 'lacquer #e2648e', 'lacquer #fff4e4'), hole=[(0, -.32), (0, .2), (.15, .22), (.17, .66)])
    v.line([(.24, .62, -.10), (.34, .42, -.20), (.36, .30, -.26)], 'cloth #e2b357'); v.ball(.36, .27, -.26, .03, c='cloth #e2b357')


@thing('ice_swan', cell=.0125, seed=3, far='half', tidy=3)
def ice_swan(v):
    """a swan of ice on a round table with prawns, two lobsters and lemons"""
    v.sdf(lambda x, y, z: np.hypot(x, z) < 1.0 + .022 * np.cos(np.arctan2(z, x) * 26) * np.clip((.70 - y) / .6, 0, 1), (-1.05, 0, -1.05), (1.05, .7125, 1.05), LINEN); v.lathe([(1.0, .7125), (1.0, .7375)], c='lacquer #d8eef4'); v.lathe([(.93, .7375), (.80, .775), (.60, .7875)], c=speck('lacquer #e8f6fa', 'lacquer #cfe8f0', 'lacquer #f6fdff', w=(2, 1, 1)))
    I = speck('lacquer #c4e8f4', 'lacquer #dcf4fb', 'lacquer #aeddee', w=(3, 2, 1)); v.ball(0, 1.05, -.05, .30, .24, .46, I, p=2.2); v.tube([(0, 1.12, .32), (0, 1.38, .58), (0, 1.72, .42), (0, 1.96, .40), (0, 1.98, .56)], [.13, .085, .07, .075, .09], I, n=30); v.ball(0, 1.97, .58, .085, .08, .11, I); v.tube([(0, 1.95, .66), (0, 1.90, .80)], [.045, .015], 'lacquer #e8a23c')
    for s in (-1, 1):
        v.ball(s * .07, 2.0, .62, .014, c='lacquer #1b1b22')
        for f in range(3): v.sdf(lambda x, y, z: ((z + .12 + f * .14) / .36) ** 2 + ((y - 1.30 - f * .11) / .26) ** 2 + ((x - s * (.31 + .30 * (y - 1.2) * .5)) / .045) ** 2 < 1, (-.6, .95, -.95), (.6, 1.85, .4), I)
    for i in range(26): a = i * .4833; q = .70 + (i % 2) * .13; x, z = math.cos(a) * q, math.sin(a) * q; v.tube([(x + .05 * math.cos(t + a), .80 + .012 * (t > 2), z + .05 * math.sin(t + a)) for t in np.linspace(0, 4.2, 9)], .016, 'lacquer #f08a5c')
    for a in (.6, 2.5):
        with v.at(math.cos(a) * .52, .82, math.sin(a) * .52, ry=-math.degrees(a)): v.ball(0, 0, 0, .14, .05, .07, 'lacquer #d8382a'); v.ball(-.15, 0, 0, .08, .03, .06, 'lacquer #c22e22'); [(v.ball(.18, .01, s * .11, .07, .03, .045, 'lacquer #d8382a'), v.line([(.12, .02, s * .04), (.34, .05, s * .07)], 'lacquer #a8241a')) for s in (-1, 1)]
    for i in range(7): a = i * .9 + .2; v.ball(math.cos(a) * .42, .81, math.sin(a) * .42, .045, .04, .045, 'lacquer #f0d048')


@thing('block_tower', cell=.0125, seed=8, far='half')
def block_tower(v):
    """a tower of wooden blocks taller than its players, one pull from the end"""
    v.box(-.6, .6, 0, .10, -.6, .6, 'lacquer #e2648e', r=.02); v.box(-.61, .61, .04, .06, -.61, .61, BRASS); T = ('wood #e8cb96', 'wood #d9b77e', 'wood #e8a0b8', 'wood #a8d8d0')
    for r in range(12):
        for i in range(3):
            if (r * 3 + i * 5) % 7 == 2: continue
            q = (i - 1) * .24 + v.rng.uniform(-.015, .015); y = .10 + r * .1375; o = math.sin(r * .7) * .02; s = v.rng.uniform(-.015, .015); (v.box(q - .11, q + .11, y, y + .125, -.35 + s, .35 + s, T[(r + i * 2) % 4], r=.008) if r % 2 else v.box(-.35 + o, .35 + o, y, y + .125, q - .11, q + .11, T[(r + i * 2) % 4], r=.008))


@thing('mirror_pineapple', cell=.025, seed=4, hang=True, far='half')
def mirror_pineapple(v):
    """a pineapple of little mirrors, its middle at 0; hangs from a hook at .95"""
    tone = lambda i, j, k, x, y, z: (('lacquer #d99a2c', 'lacquer #f2c454', 'chrome #fff2d0'), (lambda h: np.where(h > .85, 2, np.where(h > .45, 1, 0)))(hash3(np.floor(np.arctan2(z, x) * 6.4 + np.floor(y / .10) * .5).astype(int), np.floor(y / .10).astype(int), 0 * i, 4)))
    v.sdf(lambda x, y, z: np.hypot(x, z) < .50 * np.clip(1 - (np.abs(y) / .68) ** 2.6, 0, 1) ** .6 - .02 * (np.mod(y / .10, 1) < .2), (-.55, -.7, -.55), (.55, .7, .55), tone)
    for r in range(3):
        for i in range(8): a = (i + .5 * r) * tau / 8; c, s = math.cos(a), math.sin(a); k = .34 - r * .11; v.tube([(c * .08, .62, s * .08), (c * k * .7, .82 + r * .04, s * k * .7), (c * k * 1.1, .92 + r * .12, s * k * 1.1)], [.045, .035, .015], ('leaf #2c7a40', 'leaf #3f9a50')[i % 2])
    v.box(-.0125, .0125, .62, 1.30, -.0125, .0125, 'paint #2a2030')


@thing('club_speaker', cell=.025, far='half')
def club_speaker(v):
    """two cabinets, one on the other, cones behind rings of gold"""
    for y0, w, h, d in ((0, 1.1, 1.0, .80), (1.0, .9, .75, .65)):
        v.box(-w / 2, w / 2, y0, y0 + h, -d / 2, d / 2, 'paint #1a1820', r=.025); r = min(w, h) * .40; m = y0 + h / 2
        v.lathe([(r, d / 2 - .025), (r, d / 2 + .025)], 0, m, 'gold #e0ac44', ax='z', hole=r - .04); v.lathe([(r - .04, d / 2 - .025), (r - .04, d / 2)], 0, m, 'rubber #2c2834', ax='z'); v.lathe([(r * .55, d / 2 - .025), (r * .30, d / 2 + .025)], 0, m, 'rubber #45404f', ax='z'); v.ball(0, m, d / 2 + .02, r * .20, r * .20, .04, 'gold #e0ac44')
    for s in (-1, 1): v.box(s * .55, s * .5749, .40, .60, -.10, .10, 'steel #b4b9be')


board_list = (('board_tonight', 'Tonight', ['Sunset set  6', 'Fire pit  8', 'Neon on  9', 'Rave next door'], '#ff9ad0', .115), ('board_times', 'Set times', ['9  Moonrise', '11  Moonrise (dub)', '1  Same moon', '3  Ask it nicely'], '#c0a8ff', .105))
for n_, t_, l_, c_, s_ in board_list: thing(n_, cell=.0125, seed=5, far='half', tidy=3)(board(t_, l_, c_, s_))


# ── the festival stage ──
@thing('rave_speaker', cell=.025, far='half')
def rave_speaker(v):
    """four cabinets high, cones behind rings of gold"""
    y = 0
    for w, h, d in ((1.1, .95, .85), (1.1, .95, .85), (.9, .70, .70), (.9, .70, .70)):
        v.box(-w / 2, w / 2, y, y + h - .025, -d / 2, d / 2, 'paint #1a1820', r=.025); r = min(w, h) * .40; m = y + h / 2
        v.lathe([(r, d / 2 - .025), (r, d / 2 + .025)], 0, m, 'gold #e0ac44', ax='z', hole=r - .04); v.lathe([(r - .04, d / 2 - .025), (r - .04, d / 2)], 0, m, 'rubber #2c2834', ax='z'); v.lathe([(r * .55, d / 2 - .025), (r * .30, d / 2 + .025)], 0, m, 'rubber #45404f', ax='z'); v.ball(0, m, d / 2 + .02, r * .20, r * .20, .04, 'gold #e0ac44'); y += h


def head(v, s):
    """a moving lamp: foot, fork and drum; s = 1 stands, -1 hangs"""
    b = lambda x0, x1, y0, y1, z0, z1, c: v.box(x0, x1, min(y0 * s, y1 * s), max(y0 * s, y1 * s), z0, z1, c)
    b(-.15, .15, 0, .10, -.13, .13, 'paint #23212b'); b(-.05, .05, .02, .06, .125, .14, 'glow #35e0ff')
    for q in (-1, 1): b(q * .16 - .02, q * .16 + .02, .10, .36, -.05, .05, 'paint #2c2a35')
    b(-.17, .17, .10, .13, -.05, .05, 'paint #2c2a35')
    with v.at(0, .30 * s, 0, rx=(-62 if s > 0 else 52)): v.lathe([(.11, -.15), (.13, -.10), (.13, .13), (.115, .15)], c='paint #1b1a22', ax='z'); v.lathe([(.10, .135), (.10, .165)], c='glow #ffe2f4', ax='z')
    if s < 0: v.box(-.03, .03, 0, .16, -.03, .03, 'steel #8a9098')


@thing('moving_head', cell=.0125, hang=True, far='half')
def moving_head(v): head(v, -1)
@thing('moving_head_up', cell=.0125, far='half')
def moving_head_up(v): head(v, 1)


GLOWS = ('glow #ff3fb0', 'glow #3affd0', 'glow #ffe04a', 'glow #5a9aff')
@thing('glow_bucket', cell=.0125, seed=9, far='half')
def glow_bucket(v):
    """a bucket of glow sticks, some more in the sand round it"""
    v.lathe([(.18, 0), (.24, .34), (.25, .35)], c='steel #a4abb4', hole=[(.15, .03), (.215, .35)]); v.cyl(0, 0, .16, .20, .215, .22, c='chrome #d2d6da', hole=.19)
    for i in range(12): a = i * .5236; v.line([(.10 * math.cos(a), .06, .10 * math.sin(a)), (.20 * math.cos(a), .56 + .03 * (i % 3), .20 * math.sin(a))], GLOWS[i % 4], w=2)
    for i in range(8): a = i * 2.4; r = .42 + v.rng.uniform(0, .22); x, z = r * math.cos(a), r * math.sin(a); v.line([(x, 0, z), (x + v.rng.uniform(-.08, .08), .28, z + v.rng.uniform(-.08, .08))], GLOWS[i % 4], w=2)


def totem(v, outline, c):
    v.cyl(0, 0, 0, 1.95, .035, c='wood #c89a5c'); v.lathe([(.30, 0), (.18, .05), (.06, .09)], c='stone #d9c49a')
    for i in range(12): y = .25 + i * .14; v.cyl(0, 0, y, y + .03, .05, c='glow #9a5aff' if i % 2 else 'glow ' + c)
    P = np.array(outline); out, rim = Path(P * 1.10), Path(P)
    def f(path, a, b): return lambda x, y, z: path.contains_points(np.stack([np.ravel(x), np.ravel(y - 2.35)], 1)).reshape(np.shape(x)) & (z > a) & (z < b)
    v.sdf(f(out, -.03, .03), (-.75, 1.6, -.05), (.75, 2.95, .05), 'glow #fff4ec'); v.sdf(f(rim, -.05, .05), (-.75, 1.6, -.06), (.75, 2.95, .06), 'soft ' + c)
    for s in (-1, 1): v.tube([(s * .06, 1.93, 0), (s * .22, 1.6, .05), (s * .17, 1.28, .09)], .02, 'cloth #ff5ac0' if s > 0 else 'cloth #4ae0ff')


@thing('totem_moon', cell=.0125, far='half')
def totem_moon(v):
    a = np.linspace(.75, 2 * math.pi - .75, 30); p = [(math.cos(t) * .44, math.sin(t) * .44) for t in a]; x, y = p[0]; b = math.atan2(y, x - .20); R = math.hypot(y, x - .20); q = [(.20 + math.cos(t) * R, math.sin(t) * R) for t in np.linspace(-b, -2 * math.pi + b, 26)][1:-1]; totem(v, p + q, '#ffd880')
@thing('totem_ray', cell=.0125, far='half')
def totem_ray(v): totem(v, [(0, .32), (.18, .24), (.56, -.04), (.2, -.12), (.05, -.24), (.02, -.62), (-.02, -.62), (-.05, -.24), (-.2, -.12), (-.56, -.04), (-.18, .24)], '#4ae0ff')


@thing('glow_ball', cell=.0125, far='half')
def glow_ball(v): v.sdf(lambda x, y, z: x * x + (y - .3) ** 2 + z * z < .3 ** 2, (-.3, 0, -.3), (.3, .6, .3), bands(lambda x, y, z: np.where(np.abs(y - .3) > .275, 3, np.floor((np.arctan2(z, x) / tau + .5) * 6).astype(int) % 3), 'soft #ff5ac0', 'soft #fff0f8', 'soft #4ae0ff', 'soft #ffe04a'))
