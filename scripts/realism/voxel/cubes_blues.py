"""A blues hall in cubes: painted boards, folk pictures from floor to ceiling in frames of bottle caps, a curtain of patches, a winged heart of light, balconies, a rig; and the room behind its stage, papered with bills.
Pictures are drawn by numbers on the grid of cubes (2.5 cm a dot), so every dot is a cube. Sizes in metres unless it says cells. `T = blues(H)` holds the looks of cubes_seas and those of this file."""
import math
from functools import reduce
import numpy as np
from PIL import Image, ImageDraw
from cubes_seas import *
from cubes_book import limb
from cubes_hotel import pave, s5

INK, CREAM, RED, ORANGE, GOLD, TEAL, BLUE, INDIGO, GREEN, PLUM, BROWN, PINK, SKY, LIME, BRICK, SKIN1, SKIN2, NONE = range(18)
PAL = (0x1a0c14, 0xf4e4c0, 0xc22a24, 0xdd7428, 0xecac38, 0x1f7a8a, 0x2448a8, 0x1c2150, 0x2a7a3a, 0x5a1c4a, 0x6a3a20, 0xdc5a78, 0x5ab8c8, 0x8ab03a, 0x86241a, 0x5a2f1a, 0x8a5630)
SHOW = ((1, .28, .46), (.32, .50, 1), (1, .62, .26), (.62, .34, 1), (.26, .86, 1)); BULB = (1, .74, .44); TAU = math.tau


def blues(H):
    T = seas(H); L = H.look; one = lambda name, tones, field=None, **k: (setattr(T, name, L(tones, field, **k)), setattr(T, name + '1', L(tones, field, **{**k, 'grain': 1})))
    grain = lambda i, j, k: np.clip(1.5 + 1.5 * noise(i * .5, j * .05, k * .5, 71) + .5 * noise(i * 1.7, j * .3, k * 1.7, 72), 0, 2.99) // 1; board = lambda a, b, s: np.where(np.mod(a, 6) == 0, 0, 1 + np.floor(dice(np.floor_divide(a, 6), np.floor_divide(b + 31 * np.floor_divide(a, 6), 90), 0 * a, s) * 2.99)).astype(int)
    one('plank_x', [0x1a1318, 0x2a1d40, 0x33234a, 0x251a3c], lambda i, j, k: board(i, j, 11) + 0 * k, rough=.7, vary=.07); one('plank_z', [0x1a1318, 0x2a1d40, 0x33234a, 0x251a3c], lambda i, j, k: board(k, j, 12) + 0 * i, rough=.7, vary=.07); one('barn', [0x4a2413, 0x5e3018, 0x72401f], grain, rough=.6, vary=.08, coat=.15); one('barndark', [0x24120c, 0x2e180f], grain, rough=.7, vary=.07); one('barnlight', [0x9a6230, 0xaa7038], grain, rough=.55, vary=.07, coat=.2)
    one('boards', [0x24120a, 0x7c4522, 0x8c5028, 0x6a391c], lambda i, j, k: board(k, i, 13) + 0 * j, rough=.30, vary=.06, coat=.35); one('velvet', [0x6e121c, 0x7e1822], lambda i, j, k: (noise(i * .3, j * .1, k * .3, 5) > 0) * 1, rough=.9, vary=.08); T.backlight1 = L([0xffb060, 0xffa24a], speck([1, 1], 7, 3), grain=1, rough=.4, glow=1.5, vary=.03); one('concrete', [0x6e6a66, 0x77736e, 0x65615e], lambda i, j, k: np.clip(1.5 + 1.3 * noise(i * .1, j * .1, k * .1, 9), 0, 2.99).astype(int), rough=.8, vary=.05); T.silver = L([0xc4ccd0], rough=.10, metal=1, vary=.02, grain=1); one('green', [0x123c2c, 0x164634], lambda i, j, k: (noise(i * .4, j * .05, k * .4, 5) > 0) * 1, rough=.75, vary=.05); one('steel', [0x23222a], rough=.4, metal=.6, vary=.04); one('drape', [0x3a3442], rough=.9, vary=.06); one('case', [0x17151b], rough=.55, vary=.04)
    T.paint = [L([c], rough=.62, vary=.07, grain=1) for c in PAL]; T.cloth_ = [L([c], rough=.95, vary=.10, grain=1) for c in PAL]; T.bulb = L([0xffd890], grain=1, rough=.4, glow=5, vary=0); T.warmline = L([0xffa848], grain=1, rough=.4, glow=2.2, vary=0, wins=1); T.capsteel = L([0xb8bcc4], rough=.3, metal=.8, vary=.05, grain=1); T.neonred = L([0xff4a50], grain=1, rough=.4, glow=3.0, vary=0, wins=1); T.neongold = L([0xffc24a], grain=1, rough=.4, glow=3.0, vary=0, wins=1); T.neonblue = L([0x58b0ff], grain=1, rough=.4, glow=2.6, vary=0, wins=1); T.cobalt = [L([c], grain=1, rough=.15, glow=g, vary=.03) for c, g in ((0x2a5aff, .9), (0x3a8aff, .9), (0x1fc0d0, .8), (0xffa83a, .9))]; return T


# ── drawing by numbers: y down, as painters do ──
class Pic:
    def __init__(self, w, h, ground=NONE): self.w, self.h = int(w), int(h); self.im = Image.new('P', (self.w, self.h), ground); self.d = ImageDraw.Draw(self.im)
    def poly(self, P, c, line=None, wide=1): self.d.polygon([tuple(map(float, p)) for p in P], fill=c, outline=None); line is not None and self.d.line([tuple(map(float, p)) for p in (*P, P[0])], fill=line, width=wide); return self
    def disc(self, x, y, r, c, line=None, ry=None): ry = ry or r; self.d.ellipse((x - r, y - ry, x + r, y + ry), fill=c, outline=line); return self
    def box(self, x0, y0, x1, y1, c, line=None): self.d.rectangle((min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)), fill=c, outline=line); return self
    def line(self, P, c, wide=1): self.d.line([tuple(map(float, p)) for p in P], fill=c, width=int(wide), joint='curve'); return self
    def paste(self, other, x, y): a = np.array(other.im); m = Image.fromarray(((a != NONE) * 255).astype(np.uint8)); self.im.paste(other.im, (int(x), int(y)), m); self.d = ImageDraw.Draw(self.im); return self
    def numbers(self): """[u][v], v upwards""" ; return np.array(self.im).T[:, ::-1].copy()


def turn_(P, x, y, a, s=1.0, f=1): c, n = math.cos(a), math.sin(a); return [(x + s * (f * u * c - v * n), y + s * (f * u * n + v * c)) for u, v in P]


def heartline(x, y, s, n=36): return [(x + s * math.sin(t) ** 3, y - s / 16 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in np.linspace(0, TAU, n, endpoint=False)]


def face(p, x, y, r, c=GOLD, line=INK):
    """a sun-round face, eyes shut in song"""
    p.disc(x, y, r, c, line); e = r * .42
    for s in (-1, 1): p.line([(x + s * e - r * .2, y - r * .15), (x + s * e, y - r * .04), (x + s * e + r * .2, y - r * .15)], line, 1); p.disc(x + s * r * .55, y + r * .25, max(1, r * .13), RED)
    p.line([(x, y - r * .1), (x - r * .1, y + r * .2), (x + r * .08, y + r * .2)], line, 1); p.disc(x, y + r * .5, r * .22, RED, line, r * .16)


def guitar(p, x, y, s, a=-.5, c=ORANGE, f=1):
    """s: its length"""
    q = lambda P: turn_(P, x, y, a, s, f); ell = lambda cx, cy, rx, ry: [(cx + rx * math.cos(t), cy + ry * math.sin(t)) for t in np.linspace(0, TAU, 18, endpoint=False)]; p.poly(q([(0, -.03), (.62, -.03), (.62, .03), (0, .03)]), BROWN); p.poly(q([(.60, -.055), (.74, -.05), (.74, .05), (.60, .055)]), INK); p.poly(q(ell(-.02, 0, .15, .135)), c, INK); p.poly(q(ell(-.20, 0, .19, .185)), c, INK); p.poly(q(ell(-.05, 0, .11, .10)), c); p.poly(q(ell(-.10, 0, .06, .06)), INK); p.line(q([(-.22, 0), (.62, 0)]), CREAM, 1); p.poly(q([(-.25, -.07), (-.22, -.07), (-.22, .07), (-.25, .07)]), INK)


def bloom_(p, x, y, r, c=RED, n=7, mid=GOLD):
    for i in range(n): a = i * TAU / n; p.disc(x + math.cos(a) * r * .62, y + math.sin(a) * r * .62, r * .36, c)
    p.disc(x, y, r * .38, mid, INK if r > 6 else None)


def bird_(p, x, y, s, c=TEAL, f=1):
    b = lambda P: [(x + f * u * s, y + v * s) for u, v in P]; p.poly(b([(-.55, .18), (-.95, -.05), (-1.0, .30), (-.55, .38)]), RED, INK); p.poly(b([(-.6, .2), (-.3, -.12), (.1, -.25), (.42, -.12), (.45, .12), (.2, .4), (-.25, .45)]), c, INK); p.disc(x + f * .40 * s, y - .22 * s, .21 * s, c, INK); p.poly(b([(.56, -.30), (.86, -.18), (.56, -.12)]), GOLD); p.disc(x + f * .44 * s, y - .26 * s, max(1, .05 * s), CREAM); p.poly(b([(-.35, .0), (.08, -.02), (-.1, .28), (-.42, .24)]), GOLD, INK); [p.line(b([(u, .42), (u, .66)]), INK, 1) for u in (-.05, .12)]


def person(p, x, y, s, coat, skin, hat=None, tool=None, f=1, dress=False):
    """a player of the old school, painted flat: x, y the feet, s the height; whole and well dressed"""
    q = lambda P: [(x + f * u * s, y - v * s) for u, v in P]; [p.poly(q([(k * .03, 0), (k * .03, .36), (k * .13, .36), (k * .12, 0)]), INK if not dress else coat) for k in (-1, 1)]; [p.poly(q([(k * .02, 0), (k * .02, .04), (k * .17, .04), (k * .17, 0)]), BROWN) for k in (-1, 1)]; dress and p.poly(q([(-.20, .08), (-.10, .48), (.10, .48), (.20, .08)]), coat, INK); p.poly(q([(-.15, .32), (-.17, .62), (-.12, .74), (.12, .74), (.17, .62), (.15, .32)]), coat, INK); p.poly(q([(-.05, .74), (0, .56), (.05, .74)]), CREAM); p.line(q([(0, .72), (0, .60)]), RED, max(1, s * .02))
    p.poly(q([(-.04, .72), (-.04, .80), (.04, .80), (.04, .72)]), skin); p.disc(x, y - .87 * s, .085 * s, skin, INK, .10 * s)
    if hat is not None: p.box(x - .14 * s, y - .945 * s, x + .14 * s, y - .925 * s, hat); p.box(x - .085 * s, y - 1.04 * s, x + .085 * s, y - .94 * s, hat); p.box(x - .085 * s, y - .965 * s, x + .085 * s, y - .945 * s, GOLD)
    if s > 34: [p.line(q([(k * .055, .875), (k * .02, .865)]), INK, 1) for k in (-1, 1)]; p.line(q([(-.025, .82), (.03, .82)]), CREAM, 1)
    w = max(2, round(s * .065))
    if tool == 'guitar': guitar(p, x + f * .02 * s, y - .50 * s, .62 * s, -.42 * f, ORANGE, f); p.line(q([(-.14, .70), (-.20, .52), (-.06, .48)]), coat, w); p.line(q([(.14, .70), (.26, .58), (.24, .64)]), coat, w); p.disc(x - f * .05 * s, y - .48 * s, .03 * s, skin); p.disc(x + f * .25 * s, y - .64 * s, .03 * s, skin)
    if tool == 'horn': p.poly(q([(.06, .83), (.30, .79), (.46, .90), (.50, .70), (.30, .74), (.06, .80)]), GOLD, INK); p.line(q([(-.13, .70), (.02, .62), (.16, .78)]), coat, w); p.line(q([(.13, .70), (.20, .64), (.26, .76)]), coat, w)
    if tool == 'bass': p.poly(q([(.14, .02), (.10, .22), (.16, .32), (.13, .48), (.22, .55), (.31, .48), (.28, .32), (.34, .22), (.30, .02)]), BRICK, INK); p.line(q([(.22, .1), (.22, 1.05)]), INK, max(1, s * .025)); p.line(q([(.13, .70), (.24, .82)]), coat, w); p.line(q([(-.13, .70), (.02, .52), (.20, .40)]), coat, w)
    if tool == 'keys': p.poly(q([(.10, 0), (.10, .52), (.48, .52), (.48, 0)]), INK, CREAM); p.poly(q([(.02, .36), (.02, .41), (.20, .41), (.20, .36)]), CREAM); p.line(q([(.13, .68), (.10, .44)]), coat, w)
    if tool == 'mic': p.line(q([(.13, 0), (.13, .80)]), INK, 1); p.disc(x + f * .13 * s, y - .81 * s, max(1, .03 * s), GOLD); p.line(q([(.13, .70), (.24, .62), (.14, .74)]), coat, w); p.line(q([(-.14, .70), (-.32, .84)]), coat, w); p.disc(x - f * .33 * s, y - .86 * s, .03 * s, skin)
    if tool == 'drum': p.box(x + f * .02 * s, y - .34 * s, x + f * .46 * s, y, RED, CREAM); p.box(x + f * .0 * s, y - .36 * s, x + f * .48 * s, y - .33 * s, GOLD); p.line(q([(.13, .70), (.22, .52), (.34, .40)]), coat, w); p.line(q([(-.13, .70), (.0, .54), (.14, .42)]), coat, w)


KINDS = ('heart', 'sun', 'hand', 'guitar', 'bird', 'flower', 'keys', 'eye', 'rooster', 'horn', 'fish', 'moon', 'words', 'star')
GROUNDS = (INDIGO, TEAL, RED, PLUM, GOLD, BLUE, GREEN, ORANGE)


def folk(kind, w, h, seed=0):
    """one painted board"""
    g = GROUNDS[seed % 8]; p = Pic(w, h, g); m = min(w, h); x, y = w / 2, h / 2; a, b = ((GOLD, CREAM) if g in (INDIGO, PLUM, BLUE, RED) else (RED, CREAM) if g != RED else (GOLD, INK)); rng = np.random.default_rng(seed)
    for _ in range(int(w * h / 90)): p.disc(rng.uniform(2, w - 2), rng.uniform(2, h - 2), .6, b)
    if kind == 'heart':
        [p.poly([(x, y), (x + m * math.cos(t), y + m * math.sin(t)), (x + m * math.cos(t + .13), y + m * math.sin(t + .13))], a if a != RED else GOLD) for t in np.arange(0, TAU, TAU / 12)]; s = m * .36; p.poly(heartline(x, y, s + 2), CREAM); p.poly(heartline(x, y, s), RED if g != RED else PLUM); p.poly(heartline(x, y, s * .55), GOLD); p.disc(x, y - s * .05, s * .16, INK)
    elif kind == 'sun': r = m * .25; [p.poly([(x + math.cos(t - .16) * r, y + math.sin(t - .16) * r), (x + math.cos(t) * m * (.47 if i % 2 else .39), y + math.sin(t) * m * (.47 if i % 2 else .39)), (x + math.cos(t + .16) * r, y + math.sin(t + .16) * r)], ORANGE if i % 2 and g != ORANGE else CREAM) for i, t in enumerate(np.arange(0, TAU, TAU / 14))]; face(p, x, y, r, GOLD if g != GOLD else CREAM)
    elif kind == 'hand':
        s = m * .42; c = CREAM if g != CREAM else RED; p.poly([(x - s * .42, y + s), (x - s * .5, y), (x + s * .5, y), (x + s * .42, y + s)], c, INK); [p.poly([(x + u * s - s * .10, y + 2), (x + u * s - s * .10, y - l * s), (x + u * s, y - l * s - s * .1), (x + u * s + s * .10, y - l * s), (x + u * s + s * .10, y + 2)], c, INK) for u, l in ((-.38, .62), (-.13, .82), (.13, .78), (.38, .58))]; p.box(x - s * .44, y - 1, x + s * .44, y + 3, c); p.poly([(x + s * .44, y + s * .5), (x + s * .80, y + s * .02), (x + s * .66, y - s * .10), (x + s * .40, y + s * .15)], c, INK); p.disc(x, y + s * .42, s * .30, TEAL if g != TEAL else BLUE, INK, s * .19); p.disc(x, y + s * .42, s * .10, INK)
    elif kind == 'guitar': [p.line([(0, k), (w, k - h * .4)], b if (i % 2) else a, 1) for i, k in enumerate(range(4, int(h * 1.4), 7))]; guitar(p, x - m * .02, y + m * .10, max(w, h) * .92, -1.05 if h > w else -.35, ORANGE if g not in (ORANGE, RED) else TEAL)
    elif kind == 'bird': [p.line([(x - w * .4, h - 4), (x + (i - 1) * w * .2, h * .62)], GREEN if g != GREEN else INK, 1) for i in range(3)]; bird_(p, x, y, m * .40, TEAL if g not in (TEAL, BLUE) else ORANGE, 1 if seed % 2 else -1); [bloom_(p, q * w, r * h, m * .09, PINK) for q, r in ((.14, .86), (.86, .84), (.84, .16), (.15, .15))]
    elif kind == 'flower': p.box(x - m * .16, h - m * .34, x + m * .16, h - 4, BRICK if g != RED else BLUE, CREAM); [(p.line([(x, h - m * .34), (x + q * m, y * .9 + r * m)], GREEN if g != GREEN else INK, 2), bloom_(p, x + q * m, y * .9 + r * m, m * .16, c)) for q, r, c in ((-.26, -.02, PINK), (.26, .0, CREAM), (0, -.24, RED if g != RED else GOLD))]
    elif kind == 'keys': [(p.box(4 + i * 6, h * .38, 8 + i * 6, h - 5, CREAM), (i % 7) in (0, 1, 3, 4, 5) and p.box(7 + i * 6, h * .38, 10 + i * 6, h * .70, INK)) for i in range(int((w - 8) // 6))]; [p.disc((i + .5) * w / 5, h * .22 + (i % 2) * 2, 2, a) or p.line([((i + .5) * w / 5 + 2, h * .22), ((i + .5) * w / 5 + 2, h * .06 + 2)], a, 1) for i in range(5)]
    elif kind == 'eye': [p.line([(x + math.cos(t) * m * .30, y + math.sin(t) * m * .30), (x + math.cos(t) * m * .47, y + math.sin(t) * m * .47)], a, 2) for t in np.arange(0, TAU, TAU / 16)]; p.poly([(x - m * .42, y), (x - m * .2, y - m * .20), (x, y - m * .25), (x + m * .2, y - m * .20), (x + m * .42, y), (x + m * .2, y + m * .20), (x, y + m * .25), (x - m * .2, y + m * .20)], CREAM, INK); p.disc(x, y, m * .17, TEAL if g != TEAL else BLUE, INK); p.disc(x, y, m * .08, INK); p.disc(x + m * .04, y - m * .05, max(1, m * .02), CREAM)
    elif kind == 'rooster': s = m * .42; b_ = lambda P: [(x + u * s, y + v * s) for u, v in P]; [p.poly(b_([(-.35, .2), (-1.0 + .1 * i, -.75 + .3 * i), (-.95 + .1 * i, -.45 + .3 * i)]), c) for i, c in enumerate((TEAL if g != TEAL else BLUE, GREEN if g != GREEN else LIME, GOLD if g != GOLD else ORANGE, RED if g != RED else PLUM))]; p.poly(b_([(-.5, .2), (-.2, .62), (.3, .55), (.55, .1), (.55, -.35), (.38, -.5), (.18, -.1)]), CREAM, INK); p.disc(x + .48 * s, y - .5 * s, .2 * s, CREAM, INK); [p.disc(x + (.36 + .12 * i) * s, y - .74 * s, .09 * s, RED if g != RED else INK) for i in range(3)]; p.poly(b_([(.64, -.55), (.9, -.45), (.64, -.38)]), ORANGE); p.disc(x + .52 * s, y - .53 * s, 1, INK); [p.line(b_([(u, .58), (u, .95), (u + .15, .95)]), INK, 1) for u in (-.05, .15)]
    elif kind == 'horn': p.poly([(w * .10, y - 1), (w * .58, y - 2), (w * .78, y - h * .30), (w * .92, y - h * .36), (w * .92, y + h * .36), (w * .78, y + h * .30), (w * .58, y + 3), (w * .10, y + 2)], GOLD if g != GOLD else ORANGE, INK); p.box(w * .28, y - m * .20, w * .54, y + m * .20, NONE if False else g, INK); p.box(w * .30, y - m * .15, w * .52, y + m * .15, GOLD if g != GOLD else ORANGE, INK); [p.box(w * u, y - m * .30, w * u + 2, y + m * .15, CREAM, INK) for u in (.33, .40, .47)]
    elif kind == 'fish': p.poly([(w * .12, y), (w * .3, y - m * .24), (w * .6, y - m * .22), (w * .76, y), (w * .6, y + m * .22), (w * .3, y + m * .24)], ORANGE if g != ORANGE else TEAL, INK); p.poly([(w * .72, y), (w * .92, y - m * .24), (w * .86, y), (w * .92, y + m * .24)], RED if g != RED else BLUE, INK); p.disc(w * .25, y - m * .06, m * .05, CREAM, INK); [p.line([(w * u, y - m * .16), (w * u + 3, y), (w * u, y + m * .16)], CREAM, 1) for u in (.38, .48, .58)]
    elif kind == 'moon': p.disc(x, y, m * .38, CREAM if g != CREAM else GOLD, INK); p.disc(x + m * .20, y - m * .04, m * .33, g); [star_(p, x + q * m, y + r * m, m * .09, GOLD if g != GOLD else RED) for q, r in ((.18, -.16), (.30, .12), (.12, .20))]; p.line([(x - m * .22, y - m * .06), (x - m * .14, y - m * .03), (x - m * .08, y - m * .07)], INK, 1)
    elif kind == 'star': star_(p, x, y, m * .46, CREAM); star_(p, x, y, m * .36, GOLD if g != GOLD else RED); face(p, x, y + m * .02, m * .15, CREAM)
    elif kind == 'words':
        [p.box(0, i * h / 6, w, (i + 1) * h / 6 - 1, (RED, CREAM)[i % 2]) for i in range(6)]; p.box(w * .1, h * .2, w * .9, h * .8, INDIGO, GOLD); [star_(p, w * (.22 + .28 * i), y, m * .13, GOLD) for i in range(3)]
    return p


def star_(p, x, y, r, c, a=-math.pi / 2): p.poly([(x + math.cos(a + i * math.pi / 5) * r * (1 if i % 2 == 0 else .42), y + math.sin(a + i * math.pi / 5) * r * (1 if i % 2 == 0 else .42)) for i in range(10)], c)


def mural(scene, w, h):
    """a long picture, h cells high: river, train, band, garden"""
    sky, land, far = {'river': (INDIGO, TEAL, BLUE), 'train': (ORANGE, BRICK, GOLD), 'band': (PLUM, RED, BRICK), 'garden': (TEAL, GREEN, SKY)}[scene]; p = Pic(w, h, sky); sx, sy = w * {'river': .74, 'train': .28, 'band': .5, 'garden': .2}[scene], h * .40; rng = np.random.default_rng(len(scene))
    [p.poly([(sx, sy), (sx + w * math.cos(t), sy + w * math.sin(t)), (sx + w * math.cos(t + TAU / 32), sy + w * math.sin(t + TAU / 32))], far) for t in np.arange(0, TAU, TAU / 16)]; [p.disc(rng.uniform(0, w), rng.uniform(0, h * .6), .7, (CREAM, GOLD)[i % 2]) for i in range(int(w / 3))]; face(p, sx, sy, h * .19, CREAM if scene == 'river' else GOLD); u = h
    p.poly([(0, h), (0, h * .74), *[(x, h * (.74 + .03 * math.sin(x / u * 2.2))) for x in range(0, w + 4, 4)], (w, h)], land)
    if scene == 'river':
        for r in range(4): p.line([(x, h * (.80 + r * .055) + math.sin(x / u * 9 + r * 2) * u * .014) for x in range(0, w + 3, 3)], (SKY, CREAM, INDIGO, SKY)[r], 1)
        b = w * .27; p.box(b - u * .52, h * .60, b + u * .50, h * .76, CREAM, INK); p.box(b - u * .58, h * .75, b + u * .56, h * .81, RED, INK); p.box(b - u * .38, h * .47, b + u * .34, h * .60, CREAM, INK); p.disc(b + u * .64, h * .69, u * .15, RED, CREAM); [p.line([(b + u * .64, h * .69), (b + u * (.64 + .15 * math.cos(t)), h * .69 + u * .15 * math.sin(t))], CREAM, 1) for t in np.arange(0, TAU, TAU / 8)]; [(p.box(b + u * k, h * .27, b + u * (k + .07), h * .47, INK), [p.disc(b + u * (k - i * .09), h * (.23 - i * .035), u * (.03 + i * .013), CREAM) for i in range(5)]) for k in (-.22, -.05)]; [p.box(b + u * (-.46 + i * .11), h * .64, b + u * (-.40 + i * .11), h * .71, GOLD) for i in range(9)]; person(p, w * .56, h * .90, u * .62, RED, SKIN1, INK, 'guitar'); person(p, w * .90, h * .90, u * .58, GOLD, SKIN2, BROWN, 'horn', -1); [bird_(p, w * q, h * r, u * .10, CREAM, f) for q, r, f in ((.47, .2, 1), (.62, .28, -1))]
    elif scene == 'train':
        [p.line([(0, h * y), (w, h * y)], CREAM, 1) for y in (.90, .94)]; [p.line([(x, h * .885), (x, h * .955)], INK, 1) for x in range(3, w, 7)]; x0 = w * .40
        for c in range(4): x = x0 + c * u * .60; p.box(x, h * .60, x + u * .55, h * .84, (BLUE, GREEN, PLUM, GOLD)[c], INK); [p.box(x + u * (.05 + i * .125), h * .65, x + u * (.13 + i * .125), h * .73, CREAM) for i in range(4)]; [p.disc(x + u * q, h * .865, u * .05, INK, CREAM) for q in (.12, .42)]
        e = x0 - u * .66; p.box(e, h * .62, e + u * .42, h * .84, INK); p.box(e + u * .40, h * .48, e + u * .62, h * .84, RED, INK); p.box(e + u * .45, h * .53, e + u * .57, h * .63, GOLD); p.poly([(e + u * .08, h * .62), (e + u * .04, h * .44), (e + u * .22, h * .44), (e + u * .18, h * .62)], INK); [p.disc(e + u * (.12 - i * .13), h * (.36 - i * .05), u * (.05 + i * .02), CREAM) for i in range(5)]; [p.disc(e + u * q, h * .865, u * .06, RED, CREAM) for q in (.08, .24, .5)]; p.poly([(e, h * .84), (e - u * .12, h * .90), (e, h * .90)], GOLD); person(p, w * .09, h * .95, u * .66, BLUE, SKIN2, INK, 'horn'); person(p, w * .955, h * .95, u * .60, CREAM, SKIN1, None, 'guitar', -1)
    elif scene == 'band':
        for i, (c, k, hat, tool) in enumerate(((TEAL, SKIN1, INK, 'horn'), (GOLD, SKIN2, None, 'guitar'), (GREEN, SKIN1, CREAM, 'bass'), (BLUE, SKIN2, INK, 'keys'), (CREAM, SKIN1, None, 'mic'), (ORANGE, SKIN2, BROWN, 'drum'), (PINK, SKIN1, INK, 'horn'))): person(p, w * (.06 + i * .138), h * (.95 + (i % 2) * .02), u * .70, c, k, hat, tool, 1, tool == 'mic')
        [(p.disc(x, y, 2, CREAM), p.line([(x + 2, y), (x + 2, y - 7)], CREAM, 1)) for x, y in ((w * rng.uniform(.03, .97), h * rng.uniform(.10, .24)) for _ in range(12))]
    else:
        for i in range(9): x, y = w * (.06 + i * .11), h * (.34 + (i * 5 % 4) * .06); p.line([(x, h), (x + u * .05, h * .7), (x, y)], INDIGO, 2); [p.poly([(x + u * .03, h * t), (x + s * u * .16, h * (t - .07)), (x + u * .03, h * (t - .05))], LIME) for t, s in ((.82, 1), (.72, -1), (.62, 1))]; bloom_(p, x, y, u * .13, (RED, GOLD, PINK, CREAM)[i % 4], 8, (GOLD, RED, CREAM, RED)[i % 4])
        [bird_(p, w * x, h * y, u * .16, c, f) for x, y, c, f in ((.34, .20, RED, 1), (.66, .16, BLUE, -1), (.88, .24, ORANGE, -1))]
    return p


def flagstrip(w, h, seed=0):
    """a long painted strip: triangles, hearts, stars, hands by turns"""
    p = Pic(w, h, (RED, INDIGO, TEAL, PLUM)[seed % 4]); n = max(1, round(w / (h * 1.15))); s = w / n
    for i in range(n):
        x = i * s; c = ((GOLD, CREAM), (TEAL, GOLD), (CREAM, RED), (ORANGE, INDIGO))[(i + seed) % 4]; p.poly([(x, h), (x + s / 2, 0), (x + s, h)], c[0]); p.poly([(x + s * .16, h), (x + s / 2, h * .30), (x + s * .84, h)], c[1]); k = (i + seed) % 3; y = h * .72
        if k == 0: p.poly(heartline(x + s / 2, y, h * .16), RED if c[1] != RED else CREAM)
        elif k == 1: star_(p, x + s / 2, y, h * .20, RED if c[1] != RED else GOLD)
        else: p.disc(x + s / 2, y, h * .15, CREAM if c[1] != CREAM else TEAL); p.disc(x + s / 2, y, h * .07, INK)
    return p


def patches(n, m, seed=0, s=15):
    """a cloth sewn of patches, n by m cells -> numbers"""
    i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); a, b = i // s, j // s; r = lambda k: np.floor(dice(a, b, 0 * a, seed + k) * .9999 * 1e4).astype(int); tones = np.array([RED, INDIGO, GOLD, TEAL, PLUM, ORANGE, CREAM, BRICK, GREEN, BLUE, RED, PLUM]); c = tones[(a * 5 + b * 7 + r(1) % 3) % 12]; e = tones[(a * 5 + b * 7 + r(1) % 3 + 2 + r(2) % 3) % 12]; k = r(3) % 6; x, y = i % s, j % s
    on = np.select([k == 0, k == 1, k == 2, k == 3, k == 4], [(x % 5 < 2) & (y % 5 < 2), x % 5 < 2, (x // 4 + y // 4) % 2 == 0, np.abs(x - s // 2) + np.abs(y - s // 2) < s // 3, np.hypot(x - s / 2 + .5, y - s / 2 + .5) < s * .30], (x + y) % 6 < 2); out = np.where(on, e, c); return np.where((x == 0) | (y == 0), np.where((x + y) % 3 == 0, INK, CREAM), out)


# ── on walls ──
def ids_(looks_): return np.array([l.ids()[0] for l in looks_] + [0], np.uint16)
def hang(T, w, p, u, v, d=0, deep=1): N = ids_(T.paint)[p.numbers()]; w.stamp(np.repeat(N[:, :, None], deep, 2), u, v, d)


def capframe(H, T, w, u0, v0, u1, v1, d=0, wide=4, step=5, body=None):
    """a frame of old boards set with bottle caps; cells, outer edge"""
    w.frame(u0, v0, u1, v1, wide, 2, body or T.barn1, d); c = [T.paint[k] for k in (RED, GOLD, TEAL, CREAM, GREEN)]; a = wide // 2 - 1; k = 0
    for u in range(u0 + 2, u1 - 3, step): k += 1; [w.cells(u, v, d + 2, u + 2, v + 2, d + 3, c[(k + s) % 5]) for s, v in ((0, v0 + a), (2, v1 - wide + a))]
    for v in range(v0 + 2 + step, v1 - 3 - step, step): k += 1; [w.cells(u, v, d + 2, u + 2, v + 2, d + 3, c[(k + s) % 5]) for s, u in ((0, u0 + a), (2, u1 - wide + a))]


def salonwall(H, T, w, u0, v0, u1, v1, seed=0, d=0, rows=(30, 38, 26), cap=True, skip=()):
    """painted boards hung edge to edge over a stretch of wall (cells), in rows of several heights; skip: places (cells) that stay free"""
    rng = np.random.default_rng(seed); v = v0; k = seed * 3; r = 0
    while v + 20 <= v1:
        h = min(rows[r % len(rows)], v1 - v); h = v1 - v if v1 - v - h < 20 else h; r += 1; free = [(u0, u1)]
        for q in skip:
            if v < q[3] and v + h > q[1]: free = [e for a, b in free for e in ((a, min(b, q[0])), (max(a, q[2]), b)) if e[1] - e[0] >= 16]
        for a, b in free:
            u = a
            while u + 16 <= b:
                wide = int(h * rng.choice([.72, .86, 1.1, 1.45])); wide = b - u if b - u - wide < 18 else wide; k += 1; kind = KINDS[k * 5 % 14]; kind = kind if wide >= h or kind not in ('horn', 'fish', 'words', 'keys') else ('guitar', 'heart', 'star', 'rooster')[k % 4]; hang(T, w, folk(kind, wide - 7, h - 7, k * 3 + r), u + 3, v + 3, d); (capframe(H, T, w, u, v, u + wide - 1, v + h - 1, d, 3, 4, (T.barn1, T.barndark1, T.barnlight1)[k % 3]) if cap else w.frame(u, v, u + wide - 1, v + h - 1, 3, 2, (T.barn1, T.gold1, T.barnlight1)[k % 3], d)); u += wide
        v += h


def bigmural(R, T, w, u, v, scene, wide, h, lamps=3, power=1.6):
    """a long picture in a frame of caps, small brass lamps over it; u, v its middle in metres"""
    H = R.hall; n, m = q_(wide), q_(h); a, b = q_(u) - n // 2, q_(v) - m // 2; hang(T, w, mural(scene, n, m), a, b, 0); capframe(H, T, w, a - 5, b - 5, a + n + 5, b + m + 5, 0, 5, 6); o = (w.o + H.lo) * CELL
    for i in range(lamps):
        c = a + int(n * (i + .5) / lamps); w.cells(c - 1, b + m + 5, 0, c + 1, b + m + 7, 14, T.brass1); w.cells(c - 4, b + m + 1, 10, c + 4, b + m + 5, 17, T.brass1); w.cells(c - 3, b + m, 11, c + 3, b + m + 1, 16, T.bulb); P = o + w.U * c * CELL + w.N * 14 * CELL + np.array([0, (b + m - 1) * CELL, 0]); t = -w.N * .55 + np.array([0, -1, 0]); R.lamp('area', at=tuple(map(float, P)), to=tuple(map(float, t)), power=power * wide / lamps, size=(.5, .12), color=BULB)


def drapes(T, w, u, v, wide, h, kind='patch', d=0, tie=0, side=1, pleat=9, seed=0, slim=.36, deep=5):
    """a heavy curtain, cells: hangs straight, or gathered at height `tie` towards one side; patches gather with it"""
    U, V, D = np.meshgrid(np.arange(wide), np.arange(h), np.arange(deep), indexing='ij'); t = np.clip(np.where(V > tie, (V - tie) / max(1, h - tie), (tie - V) / max(1, tie) * .5), 0, 1) if tie else np.ones(U.shape); f = slim + (1 - slim) * t ** .8; x = (U if side > 0 else wide - 1 - U) / f; on = x < wide; z = (deep - 2) * (.5 + .5 * np.cos(x * TAU / pleat)); P = patches(int(wide * 1.02) + 2, h, seed) if kind == 'patch' else None; c = np.clip(x, 0, wide).astype(int)
    B = ids_(T.cloth_)[P[c, V]] if kind == 'patch' else (kind.ids()[0] * np.ones(U.shape, np.uint16)).astype(np.uint16); B = np.where(on & (D <= z + 1), B, 0).astype(np.uint16)
    if tie: B[on & (np.abs(V - tie) < 2) & (D <= z + 1)] = T.gold1.ids()[0]
    B[(V < 2) & on & (D <= z + 1)] = T.gold1.ids()[0]; w.stamp(B, u, v, d)


def swags(T, w, u0, u1, v, n, drop=16, d=0, looks_=None):
    """a row of hanging bows of cloth, v their upper edge, cells"""
    s = (u1 - u0) / n
    for k in range(n):
        a, b = round(u0 + k * s), round(u0 + (k + 1) * s); W = b - a; U, V, D = np.meshgrid(np.arange(W), np.arange(drop), np.arange(4), indexing='ij'); t = (U + .5) / W * 2 - 1; low = drop * (1 - t ** 2) ** .7; y = drop - V - .5; on = y < np.maximum(2, low); z = 1.2 + 1.4 * np.cos(y / np.maximum(.35, low / drop) * TAU / 6); C = (looks_ or [T.cloth_[RED], T.cloth_[GOLD], T.cloth_[INDIGO]]); B = np.where(on & (D <= z + .6), C[k % len(C)].ids()[0], 0).astype(np.uint16); B[on & (y > low - 1.6) & (D <= z + .6)] = T.gold1.ids()[0]; w.stamp(B, a, v - drop, d)


# ── what stands and hangs ──
def balcony(R, H, T, x, z0, z1, side, y=2.10, d=1.70, name='balcony', seed=0):
    """a gallery along a side wall at x (its wall), open to the hall; side 1: it is the west wall. People stand on it at y"""
    a, b = (x, x + d) if side > 0 else (x - d, x); f = b if side > 0 else a; W = H.wall(f, 0, z1 if side > 0 else z0, 90 if side > 0 else -90); L = q_(z1 - z0); n = max(2, round((z1 - z0) / 1.75))
    with H.group(name, cut=0):
        H.box(a, y - .20, z0, b, y, z1, T.barn1); H.box(a, y - .225, z0, b, y - .20, z1, T.barndark1); W.cells(0, q_(y) - 9, 0, L, q_(y) + 1, 2, T.barn1); W.cells(0, q_(y) - 9, 2, L, q_(y) - 8, 3, T.warmline)
        hang(T, W, flagstrip(L - 4, 24, seed), 2, q_(y) + 5, 0); W.cells(0, q_(y) + 1, -2, L, q_(y) + 33, 0, T.barndark1); W.frame(0, q_(y) + 2, L, q_(y) + 32, 3, 2, T.barn1); W.cells(-1, q_(y) + 32, -4, L + 1, q_(y) + 36, 4, T.barnlight1); W.cells(-1, q_(y) + 36, -3, L + 1, q_(y) + 37, 3, T.gold1); swags(T, W, 0, L, q_(y) - 8, n * 2, 14, 0)
        for i in range(n + 1):
            u = min(max(round(L * i / n), 4), L - 4); c = (W.cell(u, 0, -5) + H.lo) * CELL; X, Z = float(c[0]), float(c[2]); H.box(X - .15, 0, Z - .15, X + .15, .15, Z + .15, T.barndark1); drum(H, X, Z, 0, .08, .15, y - .2, T.paint[(RED, TEAL, GOLD, PLUM)[i % 4]]); H.shape_(X - .15, .3, Z - .15, X + .15, y - .4, Z + .15, T.paint[CREAM], lambda P, Y, Q: (np.hypot(P - X, Q - Z) < .10) & (np.mod(np.arctan2(P - X, Q - Z) / TAU * 2 + Y * 1.6, 1) < .28)); [H.box(X - e, h_, Z - e, X + e, h_ + .06, Z + e, T.gold1) for e, h_ in ((.12, .15), (.12, 1.0), (.14, y - .30))]; W.cells(u - 2, q_(y) + 1, -2, u + 2, q_(y) + 40, 3, T.barnlight1); W.cells(u - 1, q_(y) + 40, 0, u + 1, q_(y) + 43, 2, T.bulb)
    R.lamp('area', at=((a + b) / 2, y - .26, (z0 + z1) / 2), to=(0, -1, .01), power=7, size=(d * .6, (z1 - z0) * .9), color=BULB); R.lamp('area', at=(f + side * .12, y - .30, (z0 + z1) / 2), to=(0, -1, .01), power=3, size=(.06, z1 - z0), color=BULB)


def soul(R, H, T, x, y, z):
    """wings and flames behind the beating heart (the heart itself is the game's)"""
    w = H.wall(x, y, z, 0)
    with H.group('wings', cut=0):
        n, m = 150, 92; p = Pic(n, m)
        for s in (-1, 1):
            for i in range(7): a = -.62 + i * .22; L = 70 - i * 6; o = (n / 2 + s * 16, m * .46 + i * 3.2); e = (o[0] + s * L * math.cos(a), o[1] + L * math.sin(a)); q = (-(e[1] - o[1]) / L, (e[0] - o[0]) / L); k = 5.6; mid = ((o[0] * .4 + e[0] * .6), (o[1] * .4 + e[1] * .6)); p.poly([o, (mid[0] + q[0] * k, mid[1] + q[1] * k), e, (mid[0] - q[0] * k, mid[1] - q[1] * k)], (TEAL, BLUE, GOLD)[i % 3], CREAM); p.line([o, (o[0] * .15 + e[0] * .85, o[1] * .15 + e[1] * .85)], CREAM, 1)
        hang(T, w, p, -n // 2, -m // 2 + 2, 0, 2)
        for i in range(7): u = (i - 3) * 6; h = 30 - abs(i - 3) * 5; F = Pic(9, h); F.poly([(4, 0), (8, h * .7), (6, h - 1), (2, h - 1), (0, h * .7)], 0); B = (np.array(F.im).T[:, ::-1] == 0); w.stamp(np.where(B[:, :, None], (T.neongold if i % 2 else T.neonred).ids()[0], 0).astype(np.uint16), u - 4, 26 - abs(i - 3), 1)
    R.lamp('area', at=(x, y, z + .5), to=(0, -.25, 1), power=16, size=(2.2, 1.4), color=(1, .34, .26))


def capbar(R, H, T, x, z0, z1, d=.90, h=1.10):
    """a bar along z, its guests to the west, fronted in bottle caps laid in waves; x: the side of the guests"""
    H.box(x + .05, 0, z0, x + d, h - .05, z1, T.barn1); H.box(x + .15, 0, z0 - .0, x + d, .10, z1, T.case1); H.box(x - .15, h - .05, z0 - .05, x + d + .05, h, z1 + .05, T.barnlight1); H.box(x - .10, h - .075, z0 - .025, x + d, h - .05, z1 + .025, T.gold1); W = H.wall(x + .05, 0, z0, -90); L = q_(z1 - z0); W.cells(0, 5, 0, L, 40, 1, T.barndark1); c = [T.paint[k] for k in (RED, GOLD, TEAL, CREAM, GREEN, ORANGE)]
    for i in range(L // 4 - 1):
        for j in range(8): k = int((abs((i + 60) % 14 - 7) + abs(j - 3.5) * 1.4) / 1.6); W.cells(3 + i * 4, 7 + j * 4, 1, 6 + i * 4, 10 + j * 4, 2, c[k % 6]); W.cells(4 + i * 4, 8 + j * 4, 2, 5 + i * 4, 9 + j * 4, 3, T.capsteel)
    W.cells(0, 39, 0, L, 40, 3, T.warmline); W.cells(0, 4, 0, L, 5, 2, T.gold1); H.box(x - .10, .20, z0 + .1, x - .075, .225, z1 - .1, T.brass1); [H.box(x - .10, .20, z, x + .1, .225, z + .025, T.brass1) for z in np.linspace(z0 + .3, z1 - .3, 5)]; R.lamp('area', at=(x - .06, h - .10, (z0 + z1) / 2), to=(-.3, -1, 0), power=6, size=(.05, z1 - z0 - .2), color=BULB)


def backbar(R, H, T, x, z0, z1, facing=-90, arches=3, top=2.75, d=.45, power=2.0, body=None):
    """shelves of bottles in lit niches with round heads, against a wall at x that looks west (-90) or east (90)"""
    s = 1 if facing == 90 else -1; W = H.wall(x, 0, z1 if s > 0 else z0, facing); L = q_(z1 - z0); D = q_(d); M = body or T.barn1; W.cells(0, 0, 0, L, 36, D + 6, M); W.cells(0, 36, 0, L, 38, D + 8, T.case1); W.cells(0, 35, 0, L, 36, D + 7, T.gold1); m = max(1, round(L / 24)); [W.panel(round(L * i / m) + 2, 5, round(L * (i + 1) / m) - 2, 32, [(1, 1, T.gold1), (2, 0, None), (None, 0, T.barndark1 if body is None else body)], D + 6) for i in range(m)]; t = q_(top); W.cells(0, 38, 0, L, t, 1, T.backlight1 if hasattr(T, 'backlight1') else T.amber1)
    for i in range(arches):
        a, b = round(L * i / arches), round(L * (i + 1) / arches); n, m_ = b - a, t - 38; I, J = np.meshgrid(np.arange(n), np.arange(m_), indexing='ij'); r = n / 2 - 5; cy = m_ - r * .55 - 5; o = np.where(J < cy, np.abs(I + .5 - n / 2) < r, np.hypot((I + .5 - n / 2), (J - cy) / .55) < r); B = np.where(~o, M.ids()[0], 0).astype(np.uint16); W.stamp(np.repeat(B[:, :, None], D, 2), a, 38, 0); e = np.zeros_like(B); q = (~o) & (np.roll(o, 1, 0) | np.roll(o, -1, 0) | np.roll(o, 1, 1) | np.roll(o, -1, 1)); e[q] = T.line1.ids()[0]; W.stamp(e[:, :, None], a, 38, D)
        for k in range(3):
            y = 38 + k * 16; k and W.cells(a + 5, y - 1, 1, b - 5, y, D - 1, T.gold1); c = (W.cell((a + b) // 2, 0, D // 2) + H.lo) * CELL; wid = n * CELL - .34; q = max(1, round(wid / .98)); [put(R, f'bot{k}', (float(c[0]), float(c[2]) + (j + .5 - q / 2) * wid / q, facing, min(1, wid / q / .98), y * CELL), model=f'lit_bottles_{(i + k) % 3 + 1}', lo=True, cut=0) for j in range(q)] if k < 2 or True else None
    W.cells(-1, t, 0, L + 1, t + 6, D + 3, M); W.cells(-1, t + 5, 0, L + 1, t + 6, D + 4, T.gold1); R.lamp('area', at=(x + s * (d + .2), 1.75, (z0 + z1) / 2), to=(s, -.2, 0), power=power * (z1 - z0), size=(z1 - z0 - .3, 1.3), color=(1, .62, .30))


def festoon(R, H, T, x0, x1, z, y, n=3, sag=.6, name='bulbs', power=8):
    at_ = lambda x: y - sag * abs(math.sin((x - x0) / (x1 - x0) * math.pi * n)) ** .8
    with H.group(name, cut=0): dots(H, [(x, at_(x), z) for x in np.arange(x0, x1, .012)], T.case1); [H.box(s5(x) - .025, at_(x) - .15, z - .025, s5(x) + .025, at_(x) - .05, z + .025, T.bulb) for x in np.arange(x0 + .4, x1 - .2, .62)]
    R.lamp('area', at=((x0 + x1) / 2, y - sag - .2, z), to=(0, -1, .01), power=power, size=((x1 - x0) * .95, .15), color=BULB)


def wildrug(w, d, c0, c1, c2, seed=0):
    """a rug of diamonds in the manner of the mills by the river -> numbers of PAL [w][d]"""
    i, j = np.meshgrid(np.arange(w), np.arange(d), indexing='ij'); b = np.minimum(np.minimum(i, w - 1 - i), np.minimum(j, d - 1 - j)); x, y = np.abs(i - w / 2 + .5), np.abs(j - d / 2 + .5); P = 44; q = np.abs(np.mod(i - w // 2 + P / 2, P) - P / 2 + .5) + np.abs(np.mod(j - d // 2 + P / 2, P) - P / 2 + .5) * 1.0; k = np.floor(q / 4).astype(int); out = np.select([k == 0, k == 1, k == 2, k == 3, k == 4, k == 5], [RED if c0 != RED else CREAM, c1, INK, c2, c1, INK], c0); m = 14; run = np.where(np.minimum(i, w - 1 - i) < np.minimum(j, d - 1 - j), j, i); t = np.abs(np.mod(run, 12) - 6); out[b < m] = c2; out[(b < m) & (b >= 3) & (t < (b - 2) * .6)] = c1; out[(b < m) & (b >= 7) & (t < (b - 6) * .6)] = RED if c2 != RED else CREAM
    for e, c in ((0, INK), (1, c1), (2, INK), (m - 1, INK), (m, c1), (m + 1, INK)): out[b == e] = c
    return out


def sunrug(r, c0=INDIGO, c1=GOLD, c2=RED):
    """a round rug, a sun with a heart in it -> NONE outside"""
    n = 2 * q_(r); p = Pic(n, n); x = n / 2; p.disc(x, x, x - .5, INK); p.disc(x, x, x - 3, c1); p.disc(x, x, x - 6, c0); [p.poly([(x + math.cos(t - .13) * x * .45, x + math.sin(t - .13) * x * .45), (x + math.cos(t) * x * .84, x + math.sin(t) * x * .84), (x + math.cos(t + .13) * x * .45, x + math.sin(t + .13) * x * .45)], (c1, c2)[i % 2]) for i, t in enumerate(np.arange(0, TAU, TAU / 20))]; p.disc(x, x, x * .50, INK); p.disc(x, x, x * .47, c1); p.disc(x, x, x * .38, c0); p.poly(heartline(x, x, x * .26), c2); p.poly(heartline(x, x, x * .13), CREAM); return p.numbers()


def rug_(H, T, N, x, z): ids = ids_(T.cloth_)[N]; H.stamp(ids[:, None, :], H.c(s5(x), 0) - N.shape[0] // 2, H.c(0, 1), H.c(s5(z), 2) - N.shape[1] // 2)


# ── behind the stage ──
GIGS = ('BUST OUTS', 'DELTA DEBT', 'LATE OUT', 'KEVIN!', 'LLAMA LIVE', 'MUD RIVER', 'SPLIT ACES', 'THE TILTS', 'NIGHT AUDIT', 'COLD GUMBO', 'TWO MIN', 'OVER DRAFT'); _FONT = {}
def font_():
    from PIL import ImageFont
    return _FONT.setdefault('f', getattr(ImageFont, 'load_default_imagefont', ImageFont.load_default)())
def write_(p, text, x, y, c, k=1):
    """letters of whole dots, their middle at x, y; k: dots a dot"""
    f = font_(); m = f.getmask(text, mode='1'); w, h = m.size; a = (np.array(list(m)).reshape(h, w) > 0); ys = np.nonzero(a.any(1))[0]; a = np.kron(a[ys.min():ys.max() + 1], np.ones((k, k), bool)); im = np.array(p.im); u, v = int(round(x - a.shape[1] / 2)), int(round(y - a.shape[0] / 2)); i, j = np.nonzero(a); q = (i + v >= 0) & (i + v < p.h) & (j + u >= 0) & (j + u < p.w); im[i[q] + v, j[q] + u] = c; pal = Image.fromarray(im.astype(np.uint8), 'L'); q2_ = Image.new('P', (p.w, p.h)); q2_.putdata(list(pal.getdata())); p.im = q2_; p.d = ImageDraw.Draw(p.im)


def bill(w, h, seed=0):
    """a bill for a concert: a name across the top in one or two lines, a picture, bars of small print"""
    name = GIGS[seed % 12]; g, a, b = ((INDIGO, GOLD, CREAM), (CREAM, RED, INK), (RED, CREAM, GOLD), (GOLD, INK, RED), (TEAL, CREAM, GOLD), (PLUM, PINK, CREAM), (INK, ORANGE, CREAM), (ORANGE, INK, CREAM))[(seed * 3 + seed // 5) % 8]; p = Pic(w, h, g); lines = name.split() if len(name) * 6 > w - 3 else [name]; top = 3 + 9 * len(lines); s = min(w - 6, h - top - 13); k = seed % 7; x, y = w / 2, top + 1 + (h - top - 12) / 2
    if k == 1: [p.disc(x, y, s / 2 * (1 - i / 7), (a, b, g)[i % 3]) for i in range(6)]; guitar(p, x, y + 2, s * 1.0, -.9, ORANGE if g != ORANGE else TEAL)
    elif k == 3: q = mural('band', int((w - 6) * 1.6), int(s * .95)); q.im = q.im.crop((int(w * .1), 0, int(w * .1) + w - 6, q.h)); q.w = w - 6; p.paste(q, 3, y - s * .48)
    elif k == 5: [p.poly([(x, y), (x + w * math.cos(t), y + w * math.sin(t)), (x + w * math.cos(t + TAU / 28), y + w * math.sin(t + TAU / 28))], b) for t in np.arange(0, TAU, TAU / 14)]; p.box(0, 0, w, top, g); p.box(0, h - 12, w, h, g); face(p, x, y, s * .33, GOLD if g != GOLD else CREAM)
    else: q = folk(('sun', 'heart', 'hand', 'eye', 'moon', 'rooster', 'bird')[seed % 7], int(s), int(s), seed + 2); p.paste(q, x - s / 2, y - s / 2)
    [write_(p, t, w / 2 + .5, 6 + 9 * i, a) for i, t in enumerate(lines)]; [p.box(w / 2 - w * q, h - 9 + 3 * i, w / 2 + w * q, h - 9 + 3 * i, (a, b)[i % 2]) for i, q in enumerate((.36, .26, .32))]; return p


def bills(H, T, w, u0, v0, u1, v1, seed=0, skip=()):
    """bills pasted over a wall edge to edge, some over others"""
    rng = np.random.default_rng(seed); k = seed * 5; hs = (46, 54, 42)
    for layer in (0, 1):
        v = v0 + layer * 18; r = 0; free_ = lambda v, h: [(a, b) for a, b in reduce(lambda F, q: [e for a, b in F for e in ((a, min(b, q[0])), (max(a, q[2]), b)) if e[1] - e[0] >= 24] if v < q[3] and v + h > q[1] else F, skip, [(u0, u1)])]
        while v + 30 <= v1:
            h = min(hs[(r + layer + seed) % 3], v1 - v); r += 1
            for a, b in free_(v, h):
                n = max(1, round((b - a) / (h * .74))); cut = [a + (b - a) * i // n for i in range(n + 1)]
                for p_, q_e in zip(cut, cut[1:]):
                    k += 1
                    if not layer: hang(T, w, bill(q_e - p_ - 1, h, k), p_, v, 0)
                    elif rng.random() < .14 and q_e - p_ >= 30: hang(T, w, bill(34, h, k + 3), p_ + 2, v, 1)
            v += h + 1


def brick(H, T):
    f = lambda i, j, k: (lambda a, r: np.where((j % 6 == 0) | (np.mod(a + (r % 2) * 5, 10) == 0), 0, 1 + np.floor(dice(np.floor_divide(a + (r % 2) * 5, 10), r, 0 * a, 3) * 3.99)))(i + k, np.floor_divide(j, 6)).astype(int); return H.look([0x3a2a26, 0x6e3224, 0x7c3a28, 0x632c22, 0x8a4630], f, grain=1, rough=.9, vary=.07)


def vanity(R, H, T, x, z, n=3, w=1.5):
    """dressing tables in a row against a north wall, a mirror in a frame of bulbs over each"""
    W = H.wall(x - n * w / 2, 0, z, 0); L = q_(n * w); W.cells(0, 28, 0, L, 31, 24, T.barndark1); W.cells(0, 31, 0, L, 32, 25, T.gold1); H_ = R.hall
    for i in range(n + 1): a = min(max(q_(i * w) - 8, 0), L - 16); W.cells(a, 0, 0, a + 16, 28, 22, T.barn1); [W.panel(a + 1, y, a + 15, y + 11, [(1, 1, T.gold1), (None, 0, T.barnlight1)], 22) for y in (2, 15)]; [W.cells(a + 7, y + 5, 22, a + 9, y + 6, 24, T.gold1) for y in (2, 15)]
    for i in range(n):
        c = q_((i + .5) * w); W.cells(c - 25, 33, 0, c + 25, 86, 3, T.barndark1); W.frame(c - 25, 33, c + 25, 86, 6, 3, T.barnlight1, 3); W.cells(c - 19, 39, 3, c + 19, 80, 4, T.silver); [W.cells(c + s * 22 - 1, y, 6, c + s * 22 + 1, y + 2, 8, T.bulb) for s in (-1, 1) for y in range(36, 84, 9)]; [W.cells(c + u - 1, y, 6, c + u + 1, y + 2, 8, T.bulb) for u in (-13, -4, 5, 14) for y in (35, 82)]
        [W.cells(c + a, 32, 10 + b, c + a + 2, 32 + h, 12 + b, T.paint[k]) for a, b, h, k in ((-17, 0, 6, PINK), (-13, 3, 4, GOLD), (14, 1, 8, TEAL), (18, 4, 3, RED), (10, 6, 3, CREAM))]
        R.lamp('area', at=(x - n * w / 2 + (i + .5) * w, 1.5, z + .24), to=(0, -.15, 1), power=7, size=(1.2, 1.2), color=BULB)


def llama(H, T, x, z, r=-18):
    """the support act: cream wool, a striped blanket, dark glasses, straw under her"""
    wool = H.look([0xe4d6bc, 0xf0e4d0, 0xf8efdf], lambda i, j, k: np.clip(1.5 + 1.6 * noise(i / 2.5, j / 2.5, k / 2.5, 5), 0, 2.99).astype(int), grain=1, rough=.95, vary=.05); a = math.radians(r); P = lambda u, y, d: (x + u * math.cos(a) + d * math.sin(a), y, z - u * math.sin(a) + d * math.cos(a)); B = lambda c, rr, look: ball(H, P(*c), rr, look)
    with H.group('llama', cut=1, gives=1):
        g = np.random.default_rng(3); C = [T.paint[GOLD], T.barnlight1]; [H.box(X, 0, Z, X + .025 * g.integers(1, 7), .025, Z + .025 * g.integers(1, 7), C[int(g.integers(2))]) for X, Z in (((x + q[0] * .8), (z + q[1] * .8)) for q in g.uniform(-1, 1, (150, 2))) if (X - x) ** 2 + (Z - z) ** 2 < .62]
        for u in (-.19, .19):
            for d in (-.33, .31): limb(H, [P(u, .62, d), P(u, .36, d), P(u, .08, d + .02)], .095, .065, wool); H.box(P(u, 0, d)[0] - .075, 0, P(u, 0, d)[2] - .075, P(u, 0, d)[0] + .075, .075, P(u, 0, d)[2] + .075, T.case1)
        B((0, .86, 0), (.35, .32, .42), wool); B((0, .88, .22), (.32, .30, .30), wool); B((0, .88, -.26), (.32, .30, .28), wool); B((0, 1.02, -.52), (.11, .13, .11), wool); limb(H, [P(0, .95, .36), P(0, 1.25, .50), P(0, 1.62, .56)], .17, .125, wool); B((0, 1.72, .60), (.15, .15, .17), wool); B((0, 1.67, .75), (.09, .085, .12), H.look([0xd8c4a4], rough=.9, vary=.05, grain=1)); B((0, 1.86, .56), (.14, .09, .13), wool); [limb(H, [P(s * .09, 1.84, .54), P(s * .11, 1.98, .53), P(s * .08, 2.07, .54)], .035, .02, wool) for s in (-1, 1)]
        c = [T.cloth_[k] for k in (PINK, RED, GOLD, TEAL, GOLD, RED, PINK)]; [H.shape_(x - .8, .72, z - .8, x + .8, 1.3, z + .8, c[i], lambda X, Y, Z, i=i: (lambda u, d: (np.abs(d + .24 - i * .08) < .041) & ((u / .385) ** 2 + ((Y - .86) / .355) ** 2 < 1) & ((u / .345) ** 2 + ((Y - .86) / .315) ** 2 > .92))((X - x) * math.cos(a) - (Z - z) * math.sin(a), (X - x) * math.sin(a) + (Z - z) * math.cos(a))) for i in range(7)]
        [B((s * .075, 1.75, .745), (.055, .045, .035), T.case1) for s in (-1, 1)]; H.box(P(0, 0, .76)[0] - .04, 1.75, P(0, 0, .76)[2] - .02, P(0, 0, .76)[0] + .04, 1.775, P(0, 0, .76)[2] + .025, T.gold1); B((0, 1.645, .865), (.03, .02, .02), T.paint[BROWN])


def buffet(R, H, T, x, z, r, w=2.4):
    """a trestle under a cloth: fruit, sandwiches, a pan of gumbo, an urn, cups, cookies"""
    W = H.wall(x, 0, z, r); n = q_(w / 2); D = 14
    with H.group('buffet', cut=1):
        W.cells(-n, 0, -D, n, 32, D, T.cloth_[TEAL]); [W.cells(u, 0, D, u + 2, 31, D + 1, T.cloth_[TEAL]) for u in range(-n + 1, n - 1, 4)]; W.cells(-n - 1, 32, -D - 1, n + 1, 34, D + 2, T.cloth_[CREAM]); [W.cells(u, 28 + abs(u % 8 - 4), D + 1, u + 1, 32, D + 2, T.cloth_[CREAM]) for u in range(-n, n)]
        o = lambda u, d: (lambda c: (float(c[0]), float(c[2])))((W.cell(u, 0, d) + H.lo) * CELL); X, Z = o(-32, 0); drum(H, X, Z, 0, .26, .85, .875, T.gold1); g = np.random.default_rng(4); [ball(H, (X + math.cos(i * 2.4) * .19 * math.sqrt(1 - i / 24), .92 + i * .010, Z + math.sin(i * 2.4) * .19 * math.sqrt(1 - i / 24)), (.055,) * 3, T.paint[(RED, GOLD, PLUM, LIME, ORANGE)[i % 5]]) for i in range(22)]
        W.cells(-12, 34, -8, 14, 35, 8, T.capsteel); [W.cells(-10 + (i % 5) * 5, 35 + k, -6 + i // 5 * 8, -6 + (i % 5) * 5 - k, 36 + k, -2 + i // 5 * 8, T.paint[c]) for i in range(10) for k, c in enumerate((GOLD, GREEN, RED, CREAM))]
        X, Z = o(26, 0); drum(H, X, Z, 0, .17, .85, 1.02, T.capsteel); drum(H, X, Z, 0, .145, 1.0, 1.025, T.paint[BRICK]); X, Z = o(40, -3); drum(H, X, Z, 0, .13, .85, 1.25, T.capsteel); drum(H, X, Z, 0, .10, 1.25, 1.32, T.capsteel); drum(H, X, Z, 0, .03, 1.32, 1.37, T.case1); [W.cells(34 + i * 4, 34, 7, 37 + i * 4, 38, 10, T.paint[CREAM]) for i in range(3)]


def pizzas(H, T, x, z, n=15):
    g = np.random.default_rng(6); card = [H.look([c], rough=.9, vary=.06, grain=1) for c in (0xd8b078, 0xe8d0a8, 0xc89a5c)]
    with H.group('pizzas', cut=1, gives=1):
        X = Z = 0.
        for i in range(n): X = float(np.clip(X + g.uniform(-.03, .035), -.08, .08)); Z = float(np.clip(Z + g.uniform(-.03, .03), -.07, .07)); a, b = round((x + X - .30) / CELL) * CELL, round((z + Z - .30) / CELL) * CELL; H.box(a, i * .075, b, a + .60, i * .075 + .05, b + .60, card[i % 3]); H.box(a + .025, i * .075 + .05, b + .025, a + .575, i * .075 + .075, b + .575, card[1]); H.box(a + .15, i * .075 + .0, b + .60, a + .45, i * .075 + .05, b + .605, T.paint[RED])
        y = n * .075; drum(H, x + X, z + Z, 0, .27, y, y + .025, T.paint[GOLD]); drum(H, x + X, z + Z, .235, .27, y, y + .05, T.barnlight1); [H.box(x + X + u, y + .025, z + Z + v, x + X + u + .05, y + .05, z + Z + v + .05, T.paint[c]) for u, v, c in ((-.15, -.05, RED), (.05, .1, RED), (.1, -.12, RED), (-.05, .12, GREEN), (-.03, -.16, INK), (.0, .0, RED), (-.18, .08, INK))]


def garments(H, T, x, z, r, w=2.0, name='rail'):
    """a rolling rail of stage clothes"""
    W = Spot_(H, x, z, r); S = T.capsteel; tones = (GOLD, RED, INK, TEAL, CREAM, PLUM, ORANGE, GREEN, BLUE)
    with H.group(name, cut=1, gives=1):
        for s in (-1, 1): W.box(s * w / 2 - .025, .05, -.025, s * w / 2 + .025, 1.75, .025, S); W.box(s * w / 2 - .025, .05, -.30, s * w / 2 + .025, .10, .30, S); [W.box(s * w / 2 - .04, 0, d - .04, s * w / 2 + .04, .05, d + .04, T.case1) for d in (-.26, .26)]
        W.box(-w / 2, 1.70, -.025, w / 2, 1.75, .025, S)
        for i, c in enumerate(tones): u = -w / 2 + .2 + i * (w - .4) / 8; h = .85 + (i % 3) * .14; W.shape(u - .07, 1.62 - h, -.28, u + .07, 1.66, .28, T.cloth_[c], lambda U, Y, D, h=h: (np.abs(D) < np.where(Y > 1.56, (1.68 - Y) * 1.7, .20 + .06 * (1.56 - Y) / h)) ); W.box(u - .015, 1.64, -.015, u + .015, 1.72, .015, S); i % 3 == 0 and W.shape(u - .08, 1.0, -.24, u + .08, 1.5, .24, T.gold1, lambda U, Y, D: (np.mod(np.floor(Y / CELL) + np.floor(D / CELL), 4) < 1) & (np.abs(D) < .20))


class Spot_:
    """axes at (x, z) turned by any angle r: u to the right as one looks at it, y up, d to the front"""
    def __init__(self, H, x, z, r): self.H, self.x, self.z = H, x, z; a = math.radians(r); self.c, self.s = math.cos(a), math.sin(a)
    def at(self, u, y, d): return (self.x + u * self.c + d * self.s, y, self.z - u * self.s + d * self.c)
    def shape(self, u0, y0, d0, u1, y1, d1, look, f=None):
        e = max(math.hypot(u, d) for u in (u0, u1) for d in (d0, d1)) + .05; self.H.shape_(self.x - e, y0, self.z - e, self.x + e, y1, self.z + e, look, lambda X, Y, Z: (lambda U, D: (U >= u0) & (U < u1) & (D >= d0) & (D < d1) & (True if f is None else f(U, Y, D)))((X - self.x) * self.c - (Z - self.z) * self.s, (X - self.x) * self.s + (Z - self.z) * self.c))
    def box(self, u0, y0, d0, u1, y1, d1, look): self.shape(u0, y0, d0, u1, y1, d1, look)


def shutter(R, H, T, x, z, r=-90, w=3.4, h=3.0, open_=1.45):
    """a roller door stuck half way, the yard behind it"""
    W = H.wall(x, 0, z, r); n = q_(w / 2); m = q_(h); o = q_(open_); W.cells(-n, 0, -4, n, m, 0, None); W.cells(-n, 0, -44, n, m, -4, None); W.cells(-n - 4, 0, -48, n + 4, m, -44, brick(H, T)); W.cells(-n, -2, -44, n, 0, 0, T.concrete1)
    for v in range(o, m, 4): W.cells(-n, v, -4, n, v + 3, -2, T.capsteel); W.cells(-n, v + 3, -4, n, v + 4, -3, T.steel1)
    W.cells(-n, o - 3, -5, n, o, -1, T.steel1); W.cells(-n - 5, 0, 0, -n, m + 14, 4, T.steel1); W.cells(n, 0, 0, n + 5, m + 14, 4, T.steel1); W.cells(-n - 5, m, 0, n + 5, m + 16, 10, T.steel1); c = [T.paint[GOLD], T.case1]; [W.cells(u, m, 10, min(u + 5, n + 5), m + 4, 11, c[(u + n + 5) // 5 % 2]) for u in range(-n - 5, n + 5, 5)]


def cable_drum(H, T, x, z, name='drum'):
    with H.group(name, cut=1): drum(H, x, z, 0, .62, .0, .075, T.barnlight1); drum(H, x, z, 0, .36, .075, .60, T.barn1); [drum(H, x, z, .36, .39, y, y + .04, T.case1) for y in np.arange(.10, .58, .08)]; drum(H, x, z, 0, .65, .60, .70, T.barnlight1); drum(H, x, z, 0, .08, .70, .705, T.case1); g = np.random.default_rng(2); [H.box(x + a, .70, z + b, x + a + .075, .7125 + .0125, z + b + .10, T.paint[CREAM if i % 3 else RED]) for i, (a, b) in enumerate(g.uniform(-.42, .36, (12, 2)))]; [drum(H, x + a, z + b, 0, .03, .70, .70 + .05 * (1 + k % 2), T.paint[c]) for k, (a, b, c) in enumerate(((.05, .05, RED), (.12, -.02, GREEN), (-.04, .14, BLUE)))]


def cone(H, T, x, z):
    H.box(x - .175, 0, z - .175, x + .175, .05, z + .175, T.paint[ORANGE]); H.shape_(x - .15, .05, z - .15, x + .15, .60, z + .15, T.paint[ORANGE], lambda X, Y, Z: np.hypot(X - x, Z - z) < .135 - .17 * (Y - .05)); H.shape_(x - .15, .25, z - .15, x + .15, .38, z + .15, T.paint[CREAM], lambda X, Y, Z: np.hypot(X - x, Z - z) < .135 - .17 * (Y - .05) + .002)
